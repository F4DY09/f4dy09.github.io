/* =====================================================================
   aristidesbp_caixa + Agente de IA — mod_produtos.js
   Módulo: Produtos, Opções, Scanner, Importação NF-e e Gerador catalogo.html
   Registro no roteador: window.ERP_MODULOS.catalogo
   Padrão: Plug & Play (IIFE) + Zero Trust
   ===================================================================== */
(function () {
    "use strict";

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 1: ESTADO INTERNO E FUNÇÕES AUTOSSUFICIENTES */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    let scanAberto = false, scanStream = null, scanReader = null, scanCb = null;
    let nfDados = { nota: "", forn: "", data: "", linhas: [] };

    /* Checksum cyrb53 (copiado via toString para o catalogo.html gerado) */
    function hashPedido(str, salt) {
        function c(s, seed) {
            let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
            for (let i = 0; i < s.length; i++) {
                const ch = s.charCodeAt(i);
                h1 = Math.imul(h1 ^ ch, 2654435761);
                h2 = Math.imul(h2 ^ ch, 1597334677);
            }
            h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
            h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
            return 4294967296 * (2097151 & h2) + (h1 >>> 0);
        }
        const t = salt + "|" + str;
        return (c(t, 1).toString(36) + c(t, 7).toString(36)).toUpperCase().slice(0, 14);
    }

    /* Leitor de código de barras (copiado via toString para o catalogo.html gerado) */
    function lerCodigo(cb) {
        var ov = document.createElement("div"), v = document.createElement("video"), msg = document.createElement("p"), x = document.createElement("button"), stream = null, aberto = true, rd = null;
        ov.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:100002;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;color:#fff;font-family:sans-serif";
        v.setAttribute("playsinline", ""); v.muted = true; v.style.cssText = "width:100%;max-width:420px;border-radius:14px;background:#000";
        msg.textContent = "Aponte a câmera para o código de barras"; msg.style.cssText = "font-size:14px;margin:0 0 10px";
        x.textContent = "Cancelar"; x.style.cssText = "margin-top:14px;padding:10px 26px;border:0;border-radius:99px;font-weight:bold";
        ov.appendChild(msg); ov.appendChild(v); ov.appendChild(x); document.body.appendChild(ov);
        function fim(txt) { if (!aberto) return; aberto = false; if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (rd) { try { rd.reset(); } catch (e) {} } ov.remove(); if (txt) cb(String(txt).trim()); }
        x.onclick = function () { fim(); };
        function erro(e) { if (!aberto) return; fim(); alert("Câmera indisponível: " + (e.message || e) + " (use HTTPS e permita o acesso)."); }
        if ("BarcodeDetector" in window) {
            navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false }).then(function (s) { stream = s; v.srcObject = s; return v.play(); }).then(function () {
                var det = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf"] });
                (function laco() { if (!aberto) return; det.detect(v).then(function (r) { if (r.length) fim(r[0].rawValue); else setTimeout(laco, 200); }).catch(function () { setTimeout(laco, 300); }); })();
            }).catch(erro);
        } else {
            var go = function () { rd = new ZXing.BrowserMultiFormatReader(); rd.decodeOnceFromVideoDevice(undefined, v).then(function (r) { fim(r.getText()); }).catch(erro); };
            if (window.ZXing) go(); else { var sc = document.createElement("script"); sc.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js"; sc.integrity = "sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB"; sc.crossOrigin = "anonymous"; sc.onload = go; sc.onerror = function () { erro(new Error("leitor indisponível (sem internet?)")); }; document.head.appendChild(sc); }
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 2: SCANNER DE CÓDIGO DE BARRAS (SRI)   */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function carregarZXing() {
        return new Promise(function (ok, no) {
            if (window.ZXing) return ok();
            const sc = document.createElement("script");
            sc.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
            sc.integrity = "sha384-BzBxP10ZE72aitqj5UMmUsbKFliP/DZqA8Wq+BNNhlIJDGoEd1tpkMYXOg9+n6sB";
            sc.crossOrigin = "anonymous";
            sc.onload = ok;
            sc.onerror = function () { no(new Error("Leitor indisponível (sem internet?)")); };
            document.head.appendChild(sc);
        });
    }

    function garantirModalScan() {
        let m = gid("modal-scan");
        if (m) return m;
        m = document.createElement("div");
        m.id = "modal-scan";
        m.className = "hidden fixed inset-0 bg-black/90 flex-col items-center justify-center p-4";
        m.style.zIndex = "99995";
        m.innerHTML =
            '<p class="text-white text-sm mb-2">Aponte a câmera para o código de barras</p>' +
            '<video id="scan-video" class="w-full max-w-md rounded bg-black" playsinline muted></video>' +
            '<button id="btn-scan-fechar" type="button" class="mt-4 bg-white text-gray-800 font-bold px-6 py-2 rounded">Cancelar</button>';
        document.body.appendChild(m);
        gid("btn-scan-fechar").onclick = fecharScanner;
        return m;
    }

    function mostrarScan(v) {
        const m = garantirModalScan();
        m.classList.toggle("hidden", !v);
        m.classList.toggle("flex", v);
    }

    function fecharScanner() {
        scanAberto = false;
        scanCb = null;
        if (scanStream) { scanStream.getTracks().forEach(function (t) { t.stop(); }); scanStream = null; }
        if (scanReader) { try { scanReader.reset(); } catch (e) {} scanReader = null; }
        const m = gid("modal-scan");
        if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
    }

    function scanOk(txt) {
        const cb = scanCb;
        fecharScanner();
        if (navigator.vibrate) navigator.vibrate(100);
        if (cb) cb(String(txt).trim());
    }

    async function abrirScanner(cb) {
        scanCb = cb;
        scanAberto = true;
        mostrarScan(true);
        const v = gid("scan-video");
        try {
            if ("BarcodeDetector" in window) {
                scanStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
                v.srcObject = scanStream;
                await v.play();
                const det = new BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"] });
                while (scanAberto) {
                    try { const r = await det.detect(v); if (r.length) return scanOk(r[0].rawValue); } catch (e) {}
                    await new Promise(function (ok) { setTimeout(ok, 200); });
                }
            } else {
                await carregarZXing();
                scanReader = new ZXing.BrowserMultiFormatReader();
                const r = await scanReader.decodeOnceFromVideoDevice(undefined, v);
                if (scanAberto) scanOk(r.getText());
            }
        } catch (e) {
            if (!scanAberto) return;
            fecharScanner();
            mostrarAlerta("Câmera indisponível: " + (e.message || e) + " (use HTTPS e permita o acesso).", "erro");
        }
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 3: OPÇÕES, CRUD E LISTA DE PRODUTOS    */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function parseOpcoes(txt) {
        return String(txt || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 8).map(function (l) {
            const i = l.indexOf(":");
            if (i < 1) return null;
            let cab = l.slice(0, i).trim(), obrig = false, multi = false, max = 1, m;
            if (cab.indexOf("*") >= 0) { obrig = true; cab = cab.replace(/\*/g, "").trim(); }
            if ((m = cab.match(/\((?:até|ate)\s*(\d+)\)\s*$/i))) { multi = true; max = Math.max(1, parseInt(m[1], 10)); cab = cab.replace(m[0], "").trim(); }
            const itens = l.slice(i + 1).split(";").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 30).map(function (x) {
                const j = x.lastIndexOf("+"), pr = j > 0 ? parseFloat(x.slice(j + 1).replace(",", ".")) : NaN;
                return !isNaN(pr) && pr >= 0 ? { nome: x.slice(0, j).trim().slice(0, 40), preco: Math.round(pr * 100) / 100 } : { nome: x.slice(0, 40), preco: 0 };
            });
            return cab && itens.length ? { nome: cab.slice(0, 40), obrig: obrig, multi: multi, max: max, itens: itens } : null;
        }).filter(Boolean);
    }

    function opcoesPrev() {
        const el = gid("prod-opcoes-prev");
        if (!el) return;
        const t = gid("prod-opcoes").value.trim(), o = parseOpcoes(t);
        el.className = "text-xs mt-1 " + (t && !o.length ? "text-red-600" : "text-green-700");
        el.textContent = !t ? "" : !o.length ? "Formato não reconhecido." : o.map(function (g) {
            return "✔ " + g.nome + (g.obrig ? "*" : "") + " (" + g.itens.length + " itens" + (g.multi ? ", até " + g.max : "") + ")";
        }).join("  ");
    }

    function vencHtml(p) {
        if (!p.venc) return "";
        const hoje = new Date().toISOString().slice(0, 10);
        const em7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
        const cls = p.venc < hoje ? "text-red-600 font-bold" : p.venc <= em7 ? "text-amber-600 font-bold" : "";
        return ' • <span class="' + cls + '">Vence: ' + esc(p.venc.split("-").reverse().join("/")) + (p.venc < hoje ? " (vencido)" : "") + '</span>';
    }

    function montarFiltroCategorias() {
        const sel = gid("filtro-admin-cat");
        if (!sel) return;
        const atual = sel.value, cats = listarCategorias();
        sel.innerHTML = '<option value="">Todas as categorias</option>' +
            cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join("");
        sel.value = cats.indexOf(atual) !== -1 ? atual : "";
    }

    function preencherCategoriasExistentes() {
        const sel = gid("prod-categoria-existente");
        if (!sel) return;
        const cats = listarCategorias();
        sel.innerHTML = '<option value="">' + (cats.length ? "↳ ou escolha uma categoria existente" : "Nenhuma categoria criada ainda") + '</option>' +
            cats.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join("");
    }

    function renderizarLista() {
        montarFiltroCategorias();
        const lista = gid("lista-admin");
        if (!lista) return;
        const produtos = catalogoAtual.produtos;
        if (!produtos.length) {
            lista.innerHTML = '<p class="p-6 text-center text-gray-500 text-sm">Nenhum produto cadastrado. Adicione ou importe em Configurações (Exemplo Unificado) ou NF-e.</p>';
            return;
        }
        const filtro = gid("filtro-admin-cat").value;
        const q = gid("busca-admin").value.trim().toLowerCase();
        let html = "";
        listarCategorias().forEach(function (cat) {
            if (filtro && cat !== filtro) return;
            const doGrupo = produtos.filter(function (p) {
                return p.categoria === cat && (!q || p.nome.toLowerCase().indexOf(q) !== -1 || String(p.codigo || "").toLowerCase().indexOf(q) !== -1);
            });
            if (!doGrupo.length) return;
            html += '<div class="bg-gray-100 px-4 py-2 font-bold text-gray-700 text-sm uppercase">' + esc(cat) + '</div>';
            doGrupo.forEach(function (prod) {
                const est = prod.controla ? estoqueDe(prod.id) : 0;
                html += '<div class="p-4 flex items-center justify-between hover:bg-gray-50 border-b gap-2">' +
                    '<div class="flex items-center gap-3 min-w-0">' +
                        '<img src="' + (prod.imagem ? esc(prod.imagem) : IMG_VAZIA) + '" class="w-12 h-12 rounded object-cover border bg-white flex-none" alt="">' +
                        '<div class="min-w-0"><h4 class="font-bold text-sm text-gray-800 truncate">' + esc(prod.nome) + '</h4>' +
                        '<p class="text-xs text-gray-500">' + (prod.orcamento ? 'Sob orçamento' : moeda(prod.preco)) +
                            (prod.tamanho ? ' • ' + esc(prod.tamanho) : '') +
                            (prod.peso ? ' • ' + prod.peso + ' kg' : '') +
                            vencHtml(prod) +
                            (prod.controla ? ' • <span class="' + (est <= prod.estMin ? 'text-red-600 font-bold' : '') + '">Estoque: ' + est + '</span>' : '') +
                        '</p></div>' +
                    '</div>' +
                    '<div class="flex gap-2 flex-none">' +
                        '<button type="button" data-edit="' + Number(prod.id) + '" class="text-blue-600 font-bold text-sm px-2 py-1">Editar</button>' +
                        '<button type="button" data-del="' + Number(prod.id) + '" class="text-red-600 font-bold text-sm px-2 py-1">Excluir</button>' +
                    '</div></div>';
            });
        });
        lista.innerHTML = html || '<p class="p-6 text-center text-gray-500 text-sm">Nenhum produto encontrado neste filtro.</p>';
    }

    function mostrarModalProduto(v) {
        const m = gid("modal-produto");
        if (!m) return;
        m.classList.toggle("hidden", !v);
        m.classList.toggle("flex", v);
    }

    function abrirModalNovo() {
        ["prod-id", "prod-nome", "prod-categoria", "prod-descricao", "prod-imagem-base64", "prod-arquivo-img", "prod-arquivo-cam", "prod-preco", "prod-tamanho", "prod-codigo", "prod-ncm", "prod-cest", "prod-cfop", "prod-un", "prod-orig", "prod-csosn", "prod-custo", "prod-estoque", "prod-estmin", "prod-peso", "prod-compra", "prod-venc", "prod-opcoes", "prod-dur"]
            .forEach(function (id) { const e = gid(id); if (e) e.value = ""; });
        gid("prod-categoria").value = gid("filtro-admin-cat").value || "";
        gid("preview-img").src = IMG_VAZIA;
        gid("modal-titulo").textContent = "Novo Produto";
        gid("prod-controla").checked = false;
        gid("prod-obs").checked = false;
        gid("prod-serv").checked = false;
        gid("prod-orc").checked = false;
        opcoesPrev();
        preencherCategoriasExistentes();
        mostrarModalProduto(true);
    }

    function editarProduto(id) {
        const prod = catalogoAtual.produtos.find(function (p) { return Number(p.id) === Number(id); });
        if (!prod) return;
        gid("modal-titulo").textContent = "Editar Produto";
        gid("prod-id").value = prod.id;
        gid("prod-nome").value = prod.nome;
        gid("prod-categoria").value = prod.categoria;
        gid("prod-descricao").value = prod.descricao;
        gid("prod-imagem-base64").value = prod.imagem;
        gid("preview-img").src = prod.imagem || IMG_VAZIA;
        gid("prod-arquivo-img").value = "";
        gid("prod-arquivo-cam").value = "";
        gid("prod-preco").value = prod.preco;
        gid("prod-tamanho").value = prod.tamanho;
        gid("prod-codigo").value = prod.codigo || "";
        gid("prod-peso").value = prod.peso || "";
        gid("prod-compra").value = prod.compra || "";
        gid("prod-venc").value = prod.venc || "";
        gid("prod-controla").checked = !!prod.controla;
        gid("prod-estoque").value = prod.controla ? estoqueDe(prod.id) : "";
        gid("prod-estmin").value = prod.estMin || "";
        gid("prod-serv").checked = !!prod.servico;
        gid("prod-dur").value = prod.duracao || "";
        gid("prod-orc").checked = !!prod.orcamento;
        gid("prod-obs").checked = !!prod.permiteObs;
        gid("prod-opcoes").value = prod.opcoesTxt || "";
        FISCAIS.forEach(function (f) { gid("prod-" + f).value = prod[f] || ""; });
        opcoesPrev();
        preencherCategoriasExistentes();
        mostrarModalProduto(true);
    }

    async function tratarFotoProduto(ev) {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        try {
            const imgB64 = await comprimirImagem(file, 300, 300, 0.8);
            gid("preview-img").src = imgB64;
            gid("prod-imagem-base64").value = imgB64;
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao processar a foto: " + err.message, "erro");
        }
    }

    async function salvarProduto() {
        const idInput = gid("prod-id").value;
        const nome = gid("prod-nome").value.trim();
        let categoria = gid("prod-categoria").value.trim();
        let preco = parseFloat(gid("prod-preco").value);
        if (isNaN(preco) && gid("prod-orc").checked) preco = 0;

        if (!nome || !categoria || isNaN(preco) || preco < 0) {
            return mostrarAlerta("Preencha nome, categoria e preço válido.", "erro");
        }

        const igual = listarCategorias().find(function (c) { return c.toLowerCase() === categoria.toLowerCase(); });
        if (igual) categoria = igual;

        const opTxt = gid("prod-opcoes").value.trim(), opcoes = parseOpcoes(opTxt);
        if (opTxt && !opcoes.length) {
            return mostrarAlerta("Opções em formato inválido. Use: Nome: item; item + preço", "erro");
        }

        const novo = {
            id: idInput ? parseInt(idInput, 10) : Date.now(),
            nome: nome,
            categoria: categoria,
            descricao: gid("prod-descricao").value.trim(),
            imagem: gid("prod-imagem-base64").value || "",
            preco: preco,
            tamanho: gid("prod-tamanho").value.trim(),
            codigo: gid("prod-codigo").value.trim(),
            peso: parseFloat(gid("prod-peso").value) || 0,
            compra: gid("prod-compra").value,
            venc: gid("prod-venc").value,
            servico: gid("prod-serv").checked,
            duracao: parseInt(gid("prod-dur").value, 10) || 0,
            orcamento: gid("prod-orc").checked,
            opcoesTxt: opTxt,
            opcoes: opcoes,
            permiteObs: gid("prod-obs").checked,
            controla: gid("prod-controla").checked,
            estMin: parseFloat(gid("prod-estmin").value) || 0,
            atualizadoEm: Date.now()
        };
        FISCAIS.forEach(function (f) { novo[f] = gid("prod-" + f).value.trim(); });

        if (idInput) {
            const idx = catalogoAtual.produtos.findIndex(function (x) { return Number(x.id) === novo.id; });
            if (idx !== -1) catalogoAtual.produtos[idx] = novo; else catalogoAtual.produtos.push(novo);
        } else {
            catalogoAtual.produtos.push(novo);
        }

        try {
            await salvarNoIndexedDB(catalogoAtual);
            if (novo.controla) {
                const dif = (parseFloat(gid("prod-estoque").value) || 0) - estoqueDe(novo.id);
                if (dif) { movEstoque(novo.id, dif, "Ajuste manual"); await salvarFin(); }
            }
            mostrarAlerta("Produto salvo com sucesso!", "sucesso");
            mostrarModalProduto(false);
            renderizarLista();
        } catch (err) {
            console.error(err);
            mostrarAlerta("Erro ao salvar: " + err.message, "erro");
        }
    }

    async function excluirProduto(id) {
        if (!confirm("Excluir este produto?")) return;
        catalogoAtual.removidos[id] = Date.now();
        catalogoAtual.produtos = catalogoAtual.produtos.filter(function (p) { return Number(p.id) !== Number(id); });
        await salvarNoIndexedDB(catalogoAtual);
        renderizarLista();
        mostrarAlerta("Produto removido.", "sucesso");
    }

    async function agruparVariacoes() {
        const norm = function (x) { return String(x || "").trim().toLowerCase(); };
        const grupos = {};
        catalogoAtual.produtos.forEach(function (p) {
            if (!p.opcoes.length && p.tamanho) {
                const k = norm(p.categoria) + "|" + norm(p.nome);
                (grupos[k] = grupos[k] || []).push(p);
            }
        });
        const lista = Object.keys(grupos).map(function (k) { return grupos[k]; }).filter(function (g) { return g.length >= 2; });
        if (!lista.length) return mostrarAlerta("Nenhum grupo com o mesmo nome e tamanhos diferentes.", "erro");
        if (!confirm("Agrupar " + lista.length + " produto(s) com vários tamanhos num só item com a opção Tamanho? Faça backup antes. Continuar?")) return;
        const sai = {};
        lista.forEach(function (g) {
            g.sort(function (a, b) { return a.preco - b.preco; });
            const base = g.find(function (p) { return p.imagem; }) || g[0], min = g[0].preco;
            const txt = "Tamanho*: " + g.map(function (p) { return p.tamanho.trim() + (p.preco > min ? " + " + Math.round((p.preco - min) * 100) / 100 : ""); }).join("; ");
            Object.assign(base, { preco: min, tamanho: "", opcoesTxt: txt, opcoes: parseOpcoes(txt), atualizadoEm: Date.now() });
            g.forEach(function (p) { if (p !== base) { sai[p.id] = 1; catalogoAtual.removidos[p.id] = Date.now(); } });
        });
        catalogoAtual.produtos = catalogoAtual.produtos.filter(function (p) { return !sai[p.id]; });
        await salvarNoIndexedDB(catalogoAtual);
        renderizarLista();
        mostrarAlerta(lista.length + " produto(s) agrupado(s)!", "sucesso");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 4: IMPORTAÇÃO DE XML DE NF-E (COMPRA)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function nfRender() {
        const mg = parseFloat(gid("nf-margem").value) || 0;
        const cel = function (i, k, v, w) { return '<td class="p-1"><input id="nf-' + i + '-' + k + '" value="' + esc(v) + '" class="border rounded p-1 ' + w + '"></td>'; };
        gid("nf-tab").innerHTML = '<tr class="text-left bg-gray-100"><th class="p-1">✓</th><th>Código</th><th>Nome</th><th>NCM</th><th>Un</th><th>Qtd</th><th>Custo</th><th>Venda</th><th></th></tr>' +
            nfDados.linhas.map(function (l, i) {
                const ex = catalogoAtual.produtos.find(function (x) { return x.codigo && x.codigo === l.cod; });
                return '<tr class="border-t"><td class="p-1"><input type="checkbox" id="nf-' + i + '-ok" checked></td>' +
                    cel(i, "cod", l.cod, "w-28") + cel(i, "nome", ex ? ex.nome : l.nome, "w-48") + cel(i, "ncm", l.ncm, "w-24") + cel(i, "un", l.un, "w-12") +
                    cel(i, "qtd", l.qtd, "w-16") + cel(i, "custo", l.custo.toFixed(2), "w-20") + cel(i, "preco", ex ? ex.preco : (l.custo * (1 + mg / 100)).toFixed(2), "w-20") +
                    '<td class="p-1 text-xs">' + (ex ? "🔄 existe" : "🆕 novo") + '</td></tr>';
            }).join("");
    }

    function nfAplicarMargem() {
        const mg = parseFloat(gid("nf-margem").value) || 0;
        nfDados.linhas.forEach(function (l, i) {
            const cu = parseFloat(gid("nf-" + i + "-custo").value) || 0;
            gid("nf-" + i + "-preco").value = (cu * (1 + mg / 100)).toFixed(2);
        });
    }

    async function nfSalvar() {
        const cat = gid("nf-cat").value.trim() || "Importados NF-e";
        let novos = 0, atual = 0, n = 0;
        nfDados.linhas.forEach(function (l, i) {
            if (!gid("nf-" + i + "-ok").checked) return;
            const v = function (k) { return gid("nf-" + i + "-" + k).value.trim(); };
            const cod = v("cod"), custo = parseFloat(v("custo")) || 0, qtd = parseFloat(v("qtd")) || 0;
            const campos = { nome: v("nome"), ncm: v("ncm"), un: v("un"), custo: custo.toFixed(2), preco: parseFloat(v("preco")) || 0, compra: nfDados.data || "", controla: true, atualizadoEm: Date.now() };
            let p = catalogoAtual.produtos.find(function (x) { return x.codigo && x.codigo === cod; });
            if (p) { Object.assign(p, campos); atual++; }
            else {
                p = Object.assign({ id: Date.now() + n++, categoria: cat, descricao: "Fornecedor: " + nfDados.forn + " • NF " + nfDados.nota, imagem: "", tamanho: "", codigo: cod, cest: l.cest, orig: l.orig, cfop: "", csosn: "", estMin: 0 }, campos);
                catalogoAtual.produtos.push(p); novos++;
            }
            if (qtd) movEstoque(p.id, qtd, "NF-e " + nfDados.nota);
        });
        await salvarNoIndexedDB(catalogoAtual);
        await salvarFin();
        const m = gid("modal-nfe"); if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
        renderizarLista();
        mostrarAlerta("NF-e " + nfDados.nota + ": " + novos + " novo(s), " + atual + " atualizado(s); estoque lançado.", "sucesso");
    }

    async function importarXMLNota(ev) {
        const file = ev.target.files && ev.target.files[0];
        ev.target.value = "";
        if (!file) return;
        const doc = new DOMParser().parseFromString(await file.text(), "application/xml");
        if (doc.getElementsByTagName("parsererror").length) return mostrarAlerta("XML inválido.", "erro");
        const dets = doc.getElementsByTagName("det");
        if (!dets.length) return mostrarAlerta("Nenhum item (det) encontrado: não parece uma NF-e.", "erro");
        const tx = function (el, tag) { const n = el.getElementsByTagName(tag)[0]; return n ? n.textContent.trim() : ""; };
        nfDados = {
            nota: tx(doc, "nNF"),
            forn: tx(doc, "xNome"),
            data: (tx(doc, "dhEmi") || tx(doc, "dEmi")).slice(0, 10),
            linhas: Array.prototype.map.call(dets, function (det) {
                const ean = tx(det, "cEAN");
                return { cod: /^\d{8,14}$/.test(ean) ? ean : tx(det, "cProd"), nome: tx(det, "xProd"), ncm: tx(det, "NCM"), cest: tx(det, "CEST"), un: tx(det, "uCom"), orig: tx(det, "orig"), qtd: parseFloat(tx(det, "qCom")) || 0, custo: parseFloat(tx(det, "vUnCom")) || 0 };
            })
        };
        gid("nf-titulo").textContent = "NF-e " + nfDados.nota + " • " + nfDados.forn;
        nfRender();
        const m = gid("modal-nfe");
        m.classList.remove("hidden"); m.classList.add("flex");
    }

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 5: GERADOR DO CATALOGO.HTML (ZERO TRUST)*/
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    function dadosPublicos(srv) {
        const c = catalogoAtual.config;
        return {
            versao: c.versaoCatalogo || "0",
            produtos: catalogoAtual.produtos.map(function (p) {
                return { id: p.id, nome: p.nome, categoria: p.categoria, descricao: p.descricao, imagem: p.imagem, preco: p.preco, tamanho: p.tamanho, codigo: p.codigo, peso: p.peso, servico: p.servico, duracao: p.duracao, orcamento: p.orcamento, opcoes: p.opcoes, permiteObs: p.permiteObs, esgotado: !!(p.controla && estoqueDe(p.id) <= 0) };
            }),
            config: { nomeLoja: c.nomeLoja, subtitulo: c.subtitulo, whatsapp: c.whatsapp, cep: c.cep, endereco: c.endereco, banner: c.banner, logo: c.logo, temaToggle: c.temaToggle, mpAtivo: c.mpAtivo, mpLink: c.mpLink, sobre: c.sobre, email: c.email, instagram: c.instagram, horario: c.horario, modo: srv ? "servicos" : "", agenda: c.agenda, agendaSlot: c.agendaSlot, agendaDias: c.agendaDias, agendaAntec: c.agendaAntec }
        };
    }

    async function exportarHTMLCompleto(modoServicos) {
        if (!catalogoAtual.produtos.length) return mostrarAlerta("Catálogo vazio. Cadastre ao menos um produto.", "erro");
        catalogoAtual.config.versaoCatalogo = Date.now().toString(36);
        await salvarNoIndexedDB(catalogoAtual);

        const json = JSON.stringify(dadosPublicos(!!modoServicos))
            .replace(/</g, "\\u003c")
            .replace(/\u2028/g, "\\u2028")
            .replace(/\u2029/g, "\\u2029");

        const FECHA = "</scr" + "ipt>";
        const csp = "default-src 'none'; script-src 'unsafe-inline' https://cdn.jsdelivr.net; style-src 'unsafe-inline'; img-src 'self' data: blob:; media-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
        const nomeArq = modoServicos ? "servicos.html" : "catalogo.html";

        const html = [
            '<!DOCTYPE html><html lang="pt-BR" data-t="light"><head>',
            '<meta charset="UTF-8">',
            '<meta http-equiv="Content-Security-Policy" content="' + csp + '">',
            '<meta name="viewport" content="width=device-width,initial-scale=1">',
            '<title>' + esc(catalogoAtual.config.nomeLoja) + '</title>',
            '<script>' + hashPedido.toString() + '\n' + lerCodigo.toString() + FECHA,
            '<style>:root{--bg:#f7f7f7;--fg:#1f2937;--mut:#6b7280;--card:#fff;--line:#e5e7eb;--a:#ea1d2c}[data-t=dark]{--bg:#111827;--fg:#f3f4f6;--mut:#9ca3af;--card:#1f2937;--line:#374151}*{box-sizing:border-box;margin:0}body{background:var(--bg);color:var(--fg);font:15px/1.5 system-ui,sans-serif;padding-bottom:90px}.hero{position:relative;height:160px;background:var(--a);display:flex;align-items:flex-end;padding:16px;overflow:hidden}.hero #banner{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.75),rgba(0,0,0,.15) 60%,transparent)}.hc{position:relative;z-index:2;display:flex;align-items:center;gap:12px;color:#fff}.logo{width:64px;height:64px;border-radius:50%;background:#fff;border:2px solid #fff;overflow:hidden;display:grid;place-items:center;font-size:30px;flex:none}.logo img{width:100%;height:100%;object-fit:cover}#tema{position:absolute;z-index:3;top:10px;right:10px;width:38px;height:38px;border-radius:50%;border:0;background:rgba(0,0,0,.4);color:#fff;cursor:pointer}.topo{position:sticky;top:0;z-index:20;background:var(--card);border-bottom:1px solid var(--line)}.tabs{display:flex;border-bottom:1px solid var(--line)}.tabs button{flex:1;border:0;border-bottom:2px solid transparent;background:none;color:var(--mut);font:600 14px inherit;padding:12px;cursor:pointer}.tabs button.on{color:var(--a);border-color:var(--a)}main{max-width:680px;margin:auto;padding:0 14px 14px}.pn{display:none}.pn.on{display:block}.filt{max-width:680px;margin:auto;padding:10px 14px 4px}.sb{display:flex;gap:8px;margin-bottom:8px}#q{flex:1;padding:10px 14px;border-radius:8px;border:0;background:var(--bg);color:var(--fg);font:inherit}.sb button{border:0;background:var(--bg);border-radius:8px;padding:0 14px;font-size:18px;cursor:pointer}.chips{display:flex;gap:8px;overflow-x:auto;padding-bottom:8px}.chip{flex:none;border:0;background:var(--bg);color:var(--mut);border-radius:99px;padding:6px 14px;font:500 14px inherit;cursor:pointer}.chip.on{background:var(--a);color:#fff}.grid{display:grid;gap:12px;margin-top:12px}.card{background:var(--card);border:1px solid var(--line);border-radius:12px;overflow:hidden}.ch{display:flex;gap:12px;padding:12px;cursor:pointer;align-items:center}.ph{width:84px;height:84px;border-radius:8px;object-fit:cover;background:var(--line);flex:none;display:grid;place-items:center;font-size:28px}.inf{flex:1;min-width:0}.inf h3{font-size:15px;font-weight:600}.inf p{color:var(--mut);font-size:12.5px}.pr{font-weight:700}.cb{display:none}.card.open .cb{display:block}.cd{padding:8px 12px 14px;border-top:1px dashed var(--line)}.act{display:flex;gap:10px;align-items:center;margin-top:12px}.qty{display:flex;align-items:center;border:1px solid var(--line);border-radius:99px}.qty button{width:36px;height:36px;border:0;background:none;color:var(--fg);font-size:18px;cursor:pointer}.qty b{min-width:24px;text-align:center}.btn{border:0;cursor:pointer;color:#fff;font:600 14px inherit;padding:10px 20px;border-radius:99px;background:var(--a);text-decoration:none;display:inline-block}.btn[disabled]{opacity:.45}.off{opacity:.6}#fab{position:fixed;left:14px;right:14px;bottom:14px;max-width:652px;margin:auto;z-index:30;display:none;justify-content:space-between;padding:14px 20px;border-radius:10px;border:0;color:#fff;font:600 15px inherit;cursor:pointer;background:var(--a);box-shadow:0 6px 18px rgba(0,0,0,.25)}#fab.on{display:flex}#sheet,#cz{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.55);display:none;align-items:flex-end}#sheet.on,#cz.on{display:flex}.sp{background:var(--bg);width:100%;max-width:560px;margin:auto;max-height:92vh;overflow:auto;border-radius:16px 16px 0 0;padding:18px}.li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px}.sp input:not([type=radio]):not([type=checkbox]),.sp select,.sp textarea{width:100%;padding:11px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--fg);font:inherit;margin-top:8px}.og{margin-top:14px}.op{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid var(--line);font-size:14px;cursor:pointer}.op span:nth-child(2){flex:1}#toast{position:fixed;top:14px;left:50%;transform:translate(-50%,-90px);background:#1f2937;color:#fff;padding:9px 16px;border-radius:99px;z-index:60;transition:.3s;font-size:14px}#toast.on{transform:translate(-50%,0)}</style></head><body>',
            '<header class="hero"><img id="banner" alt="" hidden><div class="hc"><div class="logo"><img id="logo" alt="" hidden><span id="lp">🛍️</span></div><div><h1 id="nome"></h1><p id="sub"></p></div></div><button id="tema" aria-label="Tema">🌙</button></header>',
            '<div class="topo"><nav class="tabs" id="tabs"><button class="on" data-p="menu">🍽️ Catálogo</button><button data-p="sobre">ℹ️ Quem somos</button></nav><div class="filt" id="filt"><div class="sb"><input id="q" placeholder="🔍 Nome ou código de barras..."><button id="qcam">📷</button></div><div class="chips" id="chips"></div></div></div>',
            '<main><section id="menu" class="pn on"><div class="grid" id="grid"></div></section><section id="sobre" class="pn"><div id="sobre-c"></div></section></main>',
            '<button id="fab"><span id="fq"></span><span>Ver sacola</span><span id="ft"></span></button>',
            '<div id="sheet"><div class="sp"><div style="display:flex;justify-content:space-between"><h2>Sua sacola</h2><button id="sx" style="background:none;border:0;color:var(--fg);font-size:22px">✕</button></div><div id="cl"></div><div class="li"><b>Total</b><b id="ct"></b></div><input id="fn" placeholder="Seu nome"><input id="fc" inputmode="numeric" maxlength="9" placeholder="CEP * (00000-000)"><input id="fe" maxlength="200" placeholder="Endereço (rua, número, bairro)"><input id="ftr" type="number" placeholder="Troco para? (opcional)"><div id="mp" style="margin-top:12px"></div><button class="btn" id="env" style="width:100%;margin-top:14px;background:#25d366">💬 Enviar pedido no WhatsApp</button></div></div>',
            '<div id="cz"><div class="sp"><div style="display:flex;justify-content:space-between"><h2 id="cz-t"></h2><button id="czx" style="background:none;border:0;color:var(--fg);font-size:22px">✕</button></div><div id="cz-g"></div><div id="cz-obsw"><div class="og"><b>Observações</b></div><input type="text" id="cz-obs" maxlength="120" placeholder="Ex.: sem cebola"></div><p id="cz-av" style="color:var(--a);font-size:13px;margin-top:8px"></p><div class="li"><b>Total</b><b id="cz-tot"></b></div><div class="act"><div class="qty"><button id="cz-mn">−</button><b id="cz-q">1</b><button id="cz-pl">+</button></div><button class="btn" id="cz-add" style="flex:1">Adicionar à sacola</button></div></div></div>',
            '<div id="toast"></div>',
            '<script>(function(){var D=' + json + ',C=D.config||{},SV=C.modo==="servicos",P=(D.produtos||[]).filter(function(p){return SV?p.servico:!p.servico}),$=function(i){return document.getElementById(i)},R=function(v){return "R$ "+Number(v).toFixed(2).replace(".",",")},h=function(t,c,x){var e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};var cart={},custom=[],cat="Todas",busca="";var prod=function(id){return P.filter(function(p){return String(p.id)===String(id)})[0]},lab=function(p){return p.nome+(p.tamanho?" ("+p.tamanho+")":"")};function toast(t){var e=$("toast");e.textContent=t;e.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(function(){e.classList.remove("on")},1700)}function cuPreco(z){var A=prod(z.a),v=Math.round(A.preco*100);z.s.forEach(function(x){v+=Math.round(A.opcoes[x[0]].itens[x[1]].preco*100)});return v/100}function cuNome(z){var A=prod(z.a),g={};z.s.forEach(function(x){(g[x[0]]=g[x[0]]||[]).push(A.opcoes[x[0]].itens[x[1]].nome)});var p=Object.keys(g).map(function(k){return A.opcoes[k].nome+": "+g[k].join(", ")});return lab(A)+(p.length?" ["+p.join("; ")+"]":"")}function cuSpec(z){return z.a+z.s.map(function(x){return "_"+x[0]+"-"+x[1]}).join("")}function total(){return (Object.keys(cart).reduce(function(a,k){return a+Math.round(prod(k).preco*100)*cart[k]},0)+custom.reduce(function(a,z){return a+Math.round(cuPreco(z)*100)*z.q},0))/100}function count(){return Object.keys(cart).reduce(function(a,k){return a+cart[k]},0)+custom.reduce(function(a,z){return a+z.q},0)}',
            '$("nome").textContent=C.nomeLoja||"Catálogo";$("sub").textContent=[C.subtitulo,C.endereco].filter(Boolean).join(" • ");if(C.banner){$("banner").src=C.banner;$("banner").hidden=false}if(C.logo){$("logo").src=C.logo;$("logo").hidden=false;$("lp").hidden=true}$("tema").hidden=!C.temaToggle;$("tema").onclick=function(){var n=document.documentElement.dataset.t==="dark"?"light":"dark";document.documentElement.dataset.t=n;$("tema").textContent=n==="dark"?"☀️":"🌙"};',
            '[].forEach.call(document.querySelectorAll("#tabs button"),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll("#tabs button"),function(x){x.classList.toggle("on",x===b)});[].forEach.call(document.querySelectorAll(".pn"),function(p){p.classList.toggle("on",p.id===b.dataset.p)});$("filt").hidden=b.dataset.p!=="menu"}});',
            'var sb=$("sobre-c");sb.appendChild(h("h2","","Quem somos"));sb.appendChild(h("p","",C.sobre||"Atendimento pelo WhatsApp."));if(C.horario)sb.appendChild(h("p","","🕒 "+C.horario));if(C.endereco)sb.appendChild(h("p","","📍 "+C.endereco));',
            'function chips(){var cs=["Todas"];P.forEach(function(p){if(cs.indexOf(p.categoria)<0)cs.push(p.categoria)});var b=$("chips");b.innerHTML="";cs.forEach(function(c){var x=h("button","chip"+(c===cat?" on":""),c);x.onclick=function(){cat=c;chips();grid()};b.appendChild(x)})}',
            'function grid(){var g=$("grid");g.innerHTML="";var l=P.filter(function(p){return (cat==="Todas"||p.categoria===cat)&&(!busca||(p.nome+" "+(p.descricao||"")+" "+(p.codigo||"")).toLowerCase().indexOf(busca)>=0)});if(!l.length)g.appendChild(h("p","","Nenhum produto encontrado."));l.forEach(function(p){var c=h("article","card"+(p.esgotado?" off":"")),q=1,cu=(p.opcoes&&p.opcoes.length)||p.permiteObs,hd=h("div","ch"),ph=p.imagem?h("img","ph"):h("div","ph","🛍️");if(p.imagem){ph.src=p.imagem;ph.alt=p.nome}var inf=h("div","inf");inf.appendChild(h("h3","",p.nome));if(p.descricao)inf.appendChild(h("p","",p.descricao));inf.appendChild(h("span","pr",(p.orcamento?"Sob orçamento":R(p.preco))+(p.tamanho?" • "+p.tamanho:"")));hd.appendChild(ph);hd.appendChild(inf);c.appendChild(hd);var cb=h("div","cb"),cd=h("div","cd"),ac=h("div","act"),ad=h("button","btn",p.esgotado?"Esgotado":cu?"Personalizar":"Adicionar");ad.disabled=!!p.esgotado;ad.onclick=function(){if(cu)abrirCustom(p);else{cart[p.id]=Math.min(99,(cart[p.id]||0)+q);upd();toast("✅ Adicionado")}};ac.appendChild(ad);cd.appendChild(ac);cb.appendChild(cd);c.appendChild(cb);hd.onclick=function(){c.classList.toggle("open")};g.appendChild(c)})}',
            '$("q").oninput=function(){busca=this.value.trim().toLowerCase();grid()};$("qcam").onclick=function(){lerCodigo(function(cod){$("q").value=cod;busca=cod.toLowerCase();cat="Todas";chips();grid()})};',
            'function upd(){var n=count();$("fab").classList.toggle("on",n>0);$("fq").textContent=n+(n===1?" item":" itens");$("ft").textContent=R(total());if($("sheet").classList.contains("on"))lista()}',
            'function lista(){var l=$("cl");l.innerHTML="";Object.keys(cart).forEach(function(k){var p=prod(k),r=h("div","li");r.appendChild(h("span","",cart[k]+"x "+lab(p)));r.appendChild(h("b","",R(p.preco*cart[k])));l.appendChild(r)});custom.forEach(function(z){var r=h("div","li");r.appendChild(h("span","",z.q+"x "+cuNome(z)));r.appendChild(h("b","",R(cuPreco(z)*z.q)));l.appendChild(r)});$("ct").textContent=R(total());var mp=$("mp");mp.innerHTML="";if(C.mpAtivo&&C.mpLink){var a=h("a","btn","💳 Pagar com Mercado Pago");a.href=C.mpLink;a.target="_blank";a.rel="noopener noreferrer";a.style.cssText="display:block;text-align:center;background:#009ee3";mp.appendChild(a)}}',
            '$("fab").onclick=function(){lista();$("sheet").classList.add("on")};$("sx").onclick=function(){$("sheet").classList.remove("on")};',
            'var CZ=null;function czSel(){var a=[];Object.keys(CZ.sel).forEach(function(g){CZ.sel[g].slice().sort(function(x,y){return x-y}).forEach(function(i){a.push([+g,i])})});return a}function czUp(){var p=CZ.p,faltam=(p.opcoes||[]).filter(function(o,g){return o.obrig&&!CZ.sel[g].length});$("cz-tot").textContent=R(cuPreco({a:p.id,s:czSel()})*CZ.q);$("cz-q").textContent=CZ.q;$("cz-add").disabled=faltam.length>0;$("cz-av").textContent=faltam.length?"Escolha: "+faltam.map(function(o){return o.nome}).join(", "):""}function abrirCustom(p){CZ={p:p,sel:{},q:1};$("cz-t").textContent=p.nome;var b=$("cz-g");b.innerHTML="";(p.opcoes||[]).forEach(function(o,g){CZ.sel[g]=[];var w=h("div","og");w.appendChild(h("b","",o.nome+(o.obrig?" *":"")));o.itens.forEach(function(it,i){var l=h("label","op"),inp=document.createElement("input");inp.type=o.multi?"checkbox":"radio";inp.name="g"+g;inp.onchange=function(){var s=CZ.sel[g];if(o.multi){if(inp.checked){if(s.length>=o.max){inp.checked=false;return}s.push(i)}else CZ.sel[g]=s.filter(function(x){return x!==i})}else CZ.sel[g]=[i];czUp()};l.appendChild(inp);l.appendChild(h("span","",it.nome));l.appendChild(h("span","pr",it.preco?"+ "+R(it.preco):""));w.appendChild(l)});b.appendChild(w)});$("cz-obsw").hidden=!p.permiteObs;$("cz-obs").value="";czUp();$("cz").classList.add("on")}',
            '$("cz-mn").onclick=function(){CZ.q=Math.max(1,CZ.q-1);czUp()};$("cz-pl").onclick=function(){CZ.q=Math.min(99,CZ.q+1);czUp()};$("czx").onclick=function(){$("cz").classList.remove("on")};$("cz-add").onclick=function(){custom.push({a:CZ.p.id,s:czSel(),q:CZ.q,obs:$("cz-obs").value.trim().slice(0,120)});upd();$("cz").classList.remove("on");toast("✅ Adicionado")};',
            '$("env").onclick=function(){var nome=$("fn").value.trim(),end=$("fe").value.trim(),cep=$("fc").value.replace(/\\D/g,""),num=String(C.whatsapp||"").replace(/\\D/g,"");if(!count())return alert("Sacola vazia.");if(!nome||!end||cep.length!==8)return alert("Preencha nome, endereço e CEP válido.");if(!num)return alert("WhatsApp da loja não configurado.");var cod=Date.now().toString(36).toUpperCase().slice(-6),ks=Object.keys(cart),it=ks.map(function(k){return k+"x"+cart[k]}).concat(custom.map(function(z){return cuSpec(z)+"x"+z.q})).join(";"),ver=String(D.versao||"0"),tv=parseFloat($("ftr").value)||0;if(tv&&tv<total())return alert("O troco deve ser para um valor maior que o total ("+R(total())+").");var li=[],ob=[];ks.forEach(function(k){var p=prod(k);li.push("• "+cart[k]+"x "+lab(p)+" — "+(p.orcamento?"sob orçamento":R(p.preco*cart[k])))});custom.forEach(function(z){var p=prod(z.a),o=z.obs?"📝 "+z.q+"x "+lab(p)+": "+z.obs:"";li.push("• "+z.q+"x "+cuNome(z)+" — "+(p.orcamento?"sob orçamento":R(cuPreco(z)*z.q))+(o?"\\n"+o:""));if(o)ob.push(o)});var corpo="*🧾 Itens:*\\n"+li.join("\\n");if(encodeURIComponent(corpo).length>5000)corpo=ob.length?"*🧾 Observações:*\\n"+ob.join("\\n"):"";var msg="*🛒 NOVO PEDIDO - "+(C.nomeLoja||"LOJA").toUpperCase()+"*\\n*CÓDIGO:* #"+cod+"\\n*👤 Cliente:* "+nome+"\\n*📍 Entrega:* "+end+"\\n*📮 CEP:* "+cep+"\\n\\n"+(corpo?corpo+"\\n\\n":"")+"*💰 TOTAL: "+R(total())+"*"+(tv?"\\n*💵 Troco para:* "+R(tv):"")+"\\n\\n🔐 *PED:* "+ver+"|"+cod+"|"+it+"|"+hashPedido(ver+"|"+cod+"|"+it,"");window.open("https://api.whatsapp.com/send?phone="+num+"&text="+encodeURIComponent(msg),"_blank");cart={};custom=[];$("ftr").value="";upd();$("sheet").classList.remove("on")};',
            'chips();grid();upd();})();' + FECHA + '</body></html>'
        ].join("\n");

        baixar(nomeArq, html);
        mostrarAlerta(nomeArq + " gerado com sucesso (" + Math.round(html.length / 1024) + " KB)!", "sucesso");
    }

    /* Exposição controlada para outros módulos Plug & Play (ex.: PDV) */
    window.abrirScanner = abrirScanner;
    window.exportarHTMLCompleto = exportarHTMLCompleto;
    window.hashPedido = hashPedido;

    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    /* BLOCO 6: RENDERIZAÇÃO DA TELA (ERP_MODULOS)  */
    /* 🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥🟥 */
    window.ERP_MODULOS.catalogo = {
        desenhar: function (root) {
            root.innerHTML =
                '<div class="flex flex-wrap justify-between items-center gap-2 mb-4">' +
                    '<h2 class="text-lg font-bold text-gray-700">📋 Produtos</h2>' +
                    '<div class="flex flex-wrap gap-2">' +
                        '<button id="btn-prod-novo" type="button" class="bg-adminRed text-white px-4 py-2 rounded shadow font-bold text-sm">+ Adicionar</button>' +
                        '<button id="btn-prod-agrupar" type="button" class="bg-adminDark text-white px-3 py-2 rounded shadow font-bold text-sm">🔀 Agrupar tamanhos</button>' +
                        '<label class="bg-slate-600 text-white px-3 py-2 rounded shadow font-bold text-sm cursor-pointer">📄 Importar NF-e<input id="inp-nfe-xml" type="file" accept=".xml" class="hidden"></label>' +
                        '<button id="btn-gerar-cat" type="button" class="bg-green-600 text-white px-3 py-2 rounded shadow font-bold text-sm">🚀 Gerar catálogo</button>' +
                    '</div>' +
                '</div>' +

                '<div class="flex gap-2 mb-2">' +
                    '<input id="busca-admin" placeholder="Buscar por nome ou código de barras" class="flex-1 border rounded p-2 text-sm bg-white">' +
                    '<button id="btn-busca-scan" type="button" class="bg-adminDark text-white px-4 rounded text-xl" title="Ler código de barras">📷</button>' +
                '</div>' +
                '<select id="filtro-admin-cat" class="w-full sm:w-64 border rounded p-2 text-sm bg-white mb-3"></select>' +

                '<div class="bg-white rounded-lg shadow overflow-hidden"><div id="lista-admin" class="divide-y divide-gray-200"></div></div>' +

                /* Modal Produto */
                '<div id="modal-produto" class="fixed inset-0 bg-black/70 z-50 hidden flex-col justify-center items-center p-4">' +
                    '<div class="bg-white w-full max-w-lg rounded-xl shadow-2xl flex flex-col max-h-full">' +
                        '<div class="flex justify-between items-center p-4 border-b"><h3 id="modal-titulo" class="text-lg font-bold">Produto</h3><button id="btn-modal-x" type="button" class="text-gray-500 text-xl px-2 font-bold">✕</button></div>' +
                        '<div class="p-4 overflow-y-auto space-y-3">' +
                            '<input type="hidden" id="prod-id"><input type="hidden" id="prod-imagem-base64">' +
                            '<div class="flex items-center gap-4 border p-3 rounded bg-gray-50">' +
                                '<img id="preview-img" class="w-20 h-20 object-cover rounded shadow border bg-white" alt="Prévia">' +
                                '<div class="flex-1"><label class="block text-xs font-bold text-gray-700 mb-1">Foto (opcional)</label><input type="file" id="prod-arquivo-cam" accept="image/*" capture="environment" class="text-xs w-full mb-1"><input type="file" id="prod-arquivo-img" accept="image/*" class="text-xs w-full"></div>' +
                            '</div>' +
                            '<div><label class="block text-xs font-bold mb-1">Nome *</label><input type="text" id="prod-nome" class="w-full border rounded p-2 text-sm"></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Categoria *</label><input type="text" id="prod-categoria" placeholder="Ex.: Pizzas, Bebidas..." class="w-full border rounded p-2 text-sm"><select id="prod-categoria-existente" class="w-full border rounded p-2 text-sm mt-2 bg-white"></select></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Descrição</label><textarea id="prod-descricao" rows="2" class="w-full border rounded p-2 text-sm"></textarea></div>' +
                            '<div><label class="block text-xs font-bold mb-1">Código de barras</label><div class="flex gap-2"><input type="text" id="prod-codigo" class="flex-1 border rounded p-2 text-sm"><button id="btn-prod-scan" type="button" class="bg-adminDark text-white px-3 rounded">📷</button></div></div>' +
                            '<div class="grid grid-cols-2 gap-3"><div><label class="block text-xs font-bold text-adminRed mb-1">Preço (R$) *</label><input type="number" id="prod-preco" step="0.01" min="0" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Tamanho</label><input type="text" id="prod-tamanho" placeholder="Ex.: 500 ml, M" class="w-full border rounded p-2 text-sm"></div></div>' +
                            '<div class="grid grid-cols-3 gap-2"><div><label class="block text-xs font-bold mb-1">Peso (kg)</label><input type="number" id="prod-peso" step="0.001" min="0" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Compra</label><input type="date" id="prod-compra" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs font-bold mb-1">Vencimento</label><input type="date" id="prod-venc" class="w-full border rounded p-2 text-sm"></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-controla" class="h-5 w-5"> Controlar estoque</label><div class="grid grid-cols-2 gap-3 mt-2"><div><label class="block text-xs">Quantidade</label><input type="number" id="prod-estoque" step="any" class="w-full border rounded p-2 text-sm"></div><div><label class="block text-xs">Mínimo (alerta)</label><input type="number" id="prod-estmin" step="any" class="w-full border rounded p-2 text-sm"></div></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-serv" class="h-5 w-5"> É um serviço</label><div class="grid grid-cols-2 gap-3 mt-2"><div><label class="block text-xs">Duração (min)</label><input type="number" id="prod-dur" min="0" class="w-full border rounded p-2 text-sm"></div><label class="flex items-center gap-2 text-sm mt-4"><input type="checkbox" id="prod-orc" class="h-5 w-5"> Sob orçamento</label></div></div>' +
                            '<div class="border rounded p-3"><label class="flex items-center gap-2 text-sm font-bold"><input type="checkbox" id="prod-obs" class="h-5 w-5"> Permitir observações</label><p class="text-xs font-bold mt-2">🎛️ Opções de personalização</p><textarea id="prod-opcoes" rows="3" placeholder="Tamanho*: Média; Grande + 8" class="w-full border rounded p-2 text-xs font-mono mt-1"></textarea><p id="prod-opcoes-prev" class="text-xs mt-1"></p><button id="btn-op-ex" type="button" class="text-xs underline text-gray-600">Inserir exemplo</button></div>' +
                            '<details class="border rounded p-3"><summary class="text-xs font-bold cursor-pointer">🧾 Dados fiscais (NF-e)</summary><div class="grid grid-cols-2 gap-2 mt-2"><input id="prod-ncm" placeholder="NCM (8 dígitos)" class="border rounded p-2 text-xs"><input id="prod-cest" placeholder="CEST" class="border rounded p-2 text-xs"><input id="prod-cfop" placeholder="CFOP (5102)" class="border rounded p-2 text-xs"><input id="prod-un" placeholder="Unidade (UN)" class="border rounded p-2 text-xs"><input id="prod-orig" placeholder="Origem (0)" class="border rounded p-2 text-xs"><input id="prod-csosn" placeholder="CSOSN (102)" class="border rounded p-2 text-xs"><input id="prod-custo" placeholder="Custo (R$)" class="border rounded p-2 text-xs"></div></details>' +
                        '</div>' +
                        '<div class="p-4 border-t bg-gray-50 flex justify-end gap-2 rounded-b-xl"><button id="btn-modal-cancel" type="button" class="px-4 py-2 border rounded text-gray-600 text-sm">Cancelar</button><button id="btn-modal-salvar" type="button" class="px-4 py-2 bg-adminRed text-white rounded text-sm font-bold shadow">💾 Guardar</button></div>' +
                    '</div>' +
                '</div>' +

                /* Modal NF-e */
                '<div id="modal-nfe" class="hidden fixed inset-0 bg-black/70 flex-col items-center justify-center p-2" style="z-index:60">' +
                    '<div class="bg-white rounded-xl w-full max-w-5xl max-h-full flex flex-col">' +
                        '<div class="p-3 border-b flex flex-wrap items-center gap-2"><b id="nf-titulo" class="text-sm"></b><input id="nf-cat" value="Importados NF-e" class="border rounded p-1 text-sm w-40"><input id="nf-margem" type="number" value="30" class="border rounded p-1 text-sm w-16"><button id="btn-nf-mg" type="button" class="text-xs bg-gray-200 px-2 py-1 rounded font-bold">Aplicar margem %</button><button id="btn-nf-x" type="button" class="ml-auto text-xl px-2">✕</button></div>' +
                        '<div class="overflow-auto p-2"><table id="nf-tab" class="text-xs w-full"></table></div>' +
                        '<div class="p-3 border-t text-right"><button id="btn-nf-salvar" type="button" class="bg-green-600 text-white font-bold px-4 py-2 rounded text-sm">💾 Salvar no banco</button></div>' +
                    '</div>' +
                '</div>';

            /* Vinculação de eventos */
            gid("btn-prod-novo").onclick = abrirModalNovo;
            gid("btn-prod-agrupar").onclick = agruparVariacoes;
            gid("inp-nfe-xml").onchange = importarXMLNota;
            gid("btn-gerar-cat").onclick = function () { exportarHTMLCompleto(false); };
            gid("busca-admin").oninput = renderizarLista;
            gid("filtro-admin-cat").onchange = renderizarLista;
            gid("btn-busca-scan").onclick = function () {
                abrirScanner(function (cod) {
                    gid("busca-admin").value = cod;
                    renderizarLista();
                    const p = catalogoAtual.produtos.find(function (x) { return x.codigo === cod; });
                    if (p) editarProduto(p.id); else mostrarAlerta("Código " + cod + " não cadastrado.", "erro");
                });
            };

            gid("lista-admin").onclick = function (ev) {
                const btnEdit = ev.target.closest("[data-edit]");
                if (btnEdit) return editarProduto(btnEdit.getAttribute("data-edit"));
                const btnDel = ev.target.closest("[data-del]");
                if (btnDel) return excluirProduto(btnDel.getAttribute("data-del"));
            };

            gid("btn-modal-x").onclick = function () { mostrarModalProduto(false); };
            gid("btn-modal-cancel").onclick = function () { mostrarModalProduto(false); };
            gid("btn-modal-salvar").onclick = salvarProduto;
            gid("prod-arquivo-img").onchange = tratarFotoProduto;
            gid("prod-arquivo-cam").onchange = tratarFotoProduto;
            gid("prod-categoria-existente").onchange = function () { if (this.value) gid("prod-categoria").value = this.value; this.selectedIndex = 0; };
            gid("btn-prod-scan").onclick = function () { abrirScanner(function (c) { gid("prod-codigo").value = c; }); };
            gid("prod-opcoes").oninput = opcoesPrev;
            gid("btn-op-ex").onclick = function () {
                gid("prod-opcoes").value = "Tamanho*: Pequeno; Médio + 5; Grande + 10\nAdicionais (até 3): Bacon + 4; Queijo extra + 3; Ovo + 2";
                gid("prod-obs").checked = true;
                opcoesPrev();
            };

            gid("btn-nf-mg").onclick = nfAplicarMargem;
            gid("btn-nf-x").onclick = function () { const m = gid("modal-nfe"); m.classList.add("hidden"); m.classList.remove("flex"); };
            gid("btn-nf-salvar").onclick = nfSalvar;

            renderizarLista();
        }
    };
})();
