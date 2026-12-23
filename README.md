# aristidesbp_caixa

> Documentação do projeto · versão `v2312261211` · nome anterior: ERP_ABP (o projeto no Supabase ainda usa esse nome)

O **aristidesbp_caixa** é um sistema de gestão para comércio em geral (lojas, lanchonetes, prestadores de serviço) que roda direto no navegador do celular, tablet ou computador. Ele funciona **sem internet**, pode ser instalado como aplicativo (PWA) e guarda os dados no próprio aparelho, protegidos por senha.

**Para que serve:** cadastrar produtos e serviços, vender no balcão, receber pedidos do WhatsApp, controlar entregas, estoque, caixa e contas, publicar um catálogo online e usar um agente de inteligência artificial como ajudante.

## Sumário

1. [O que o sistema faz](#1-o-que-o-sistema-faz)
2. [Tecnologias usadas](#2-tecnologias-usadas)
3. [Como funciona por dentro](#3-como-funciona-por-dentro)
4. [Índice de arquivos](#4-índice-de-arquivos)
5. [Índice de funções JS](#5-índice-de-funções-js)
6. [Funções do banco (SQL)](#6-funções-do-banco-sql)
7. [Checklist de tarefas](#7-checklist-de-tarefas)

---

## 1. O que o sistema faz

| Área | O que é possível fazer |
|---|---|
| **Produtos e serviços** | Cadastro com foto, categoria, preço, peso, validade, código de barras, opções e adicionais, estoque mínimo e dados fiscais. Importa XML de NF-e de compra e agrupa tamanhos num só item. |
| **PDV (balcão)** | Venda por busca ou câmera, Dinheiro/Pix/Cartão, troco, conferência por peso, cliente opcional e sangria. |
| **Pedidos do WhatsApp** | O lojista cola a mensagem; o sistema confere código, itens e preço com o cadastro e registra o pedido. |
| **Entregas** | Pendente → entregue → concluído, com baixa e estorno de estoque. |
| **Financeiro** | Abertura e fechamento de turno, resumo por período, cupom, impressão e XML **só para conferência** (não é nota fiscal). |
| **Controle de caixa** | Contas a pagar e a receber, parcelas, anexos (imagem/PDF), baixa e filtros. |
| **Painel** | Contas e produtos vencendo em 7 dias, estoque baixo, saldo do mês e turno. |
| **Clientes** | Cadastro, histórico de compras e atalho para o WhatsApp. |
| **Catálogo online** | Gera `catalogo.html` ou `servicos.html`, com sacola, personalização, envio pelo WhatsApp e assistente de IA opcional. |
| **Agente de IA** | Chat com 13 opções de provedor, troca automática de modelo, imagens, PDF, áudio, leitura em voz alta, Fontes e Skills. Lê boletos e propõe o lançamento, que só é gravado com confirmação. |
| **Segurança e backup** | Senha, biometria, bloqueio automático, banco cifrado, backup local e backup cifrado na nuvem, mesclagem entre aparelhos. |

**O que ainda não existe:** login online, sincronização em tempo real entre funcionários e filiais, agente trabalhando no servidor e página de assinatura. O banco para isso já foi criado, mas **nenhum arquivo do app se conecta a ele**.

## 2. Tecnologias usadas

| Camada | Tecnologia |
|---|---|
| Interface | HTML5, CSS (classes Tailwind 3.4.17 já compiladas no `index.html`), JavaScript puro, sem framework |
| Aplicativo | PWA: `manifest.webmanifest` + Service Worker |
| Dados locais | IndexedDB (`erp_abp`, `erp_abp_agente_chat`, `erp_abp_caixa_rascunho`) e `localStorage` para preferências |
| Criptografia | WebCrypto: AES-256-GCM, PBKDF2-SHA-256 (600 mil iterações nas contas novas), HKDF |
| Biometria | WebAuthn com extensão PRF |
| Aparelho | Câmera, BarcodeDetector ou ZXing 0.21.3, microfone, voz (Speech Synthesis), Wake Lock, Web Locks |
| Banco online | Supabase (PostgreSQL, RLS, Storage, Realtime, Edge Functions em Deno/TypeScript) |
| IA | Gemini, OpenAI, Claude, Grok, Groq, OpenRouter, Cerebras, SambaNova, Mistral, DeepSeek, Ollama, LM Studio e compatível com OpenAI |

## 3. Como funciona por dentro

- O `index.html` é a **casca** (telas de entrada e menu) e o `nucleo.js` cuida de login, criptografia, banco local e roteador. Cada tela é um módulo que se registra em `window.ERP_MODULOS.<nome> = { desenhar(root) }` e é aberta por `mostrarAba("<nome>")`.
- Registros da store `CatalogoStore`:

| id | Conteúdo |
|---|---|
| 1 | Produtos, clientes e configurações |
| 2 | Turnos, lançamentos e a lista das partes do financeiro |
| 2:lista:mês | Vendas, pedidos, saídas e movimentos de estoque, um registro por mês |
| 4 | Verificador da senha e chave de dados embrulhada |
| 5 | Biometria |
| 10 | Atendente virtual do catálogo |
| 11 | Conexões de IA (com as chaves de API) |

- A store `contexto` guarda as Fontes/Skills do agente **e** os anexos do Controle de Caixa.
- **Para rodar:** publicar todos os arquivos na mesma pasta, em HTTPS ou `localhost`. Abrir por arquivo ou por endereço IP não libera todos os recursos.

---

## 4. Índice de arquivos

Arquivos do sistema e do projeto. O antigo `mod_04_console.js` (console de desenvolvimento) não faz parte do site.

| Arquivo | Para que serve |
|---|---|
| `index.html` | Casca do sistema: estilos, tela de bloqueio, barra inferior e menu. |
| `nucleo.js` | Núcleo: login, criptografia, banco local, estoque, menu e roteador. |
| `mod_01_avisos.js` | Tela de avisos (backup, sincronização, responsabilidade, contato). |
| `mod_02_configs.js` | Grátis: configurações, senha, backup, restauração e apagar banco. |
| `mod_03_agente.js` | **Pago:** agente de IA e, na segunda parte do arquivo, Supabase, backup na nuvem e atendente do catálogo. |
| `mod_05_loja.js` | Dados da loja: identidade, contato, Pix, dados fiscais, banner e logo. |
| `mod_06_produtos.js` | Produtos, opções, leitor de código, NF-e de compra e gerador simples de catálogo. |
| `mod_07_pdv.js` | Venda de balcão, validação de pedidos do WhatsApp, peso e sangria. |
| `mod_08_entregas.js` | Entregas, recebimentos e cancelamento de pedidos. |
| `mod_09_financeiro.js` | Turnos, resumo por período, cupom, impressão e XML de conferência. |
| `mod_10_clientes.js` | Cadastro e histórico de clientes. |
| `mod_11_gerador.js` | Gerador personalizado do catálogo público, com IA opcional. |
| `mod_12_controlecaixa.js` | Contas a pagar/receber, parcelas, anexos, rascunho automático e leitura por IA. |
| `mod_13_dashboard.js` | Painel com vencimentos, estoque baixo, saldo e turno. |
| `sandbox_ia.html` | Página isolada para testar código escrito pela IA. |
| `sw.js` | Service Worker: rede primeiro, cache quando não há internet. |
| `manifest.webmanifest` | Nome, cores e ícones para instalar como aplicativo. |
| `icon-192.png` | Ícone 192×192. |
| `icon-512.png` | Ícone 512×512. |
| `icon-512-maskable.png` | Ícone 512×512 adaptável ao formato do Android. |
| `logo.png` | Logo deitada, usada na tela de entrada e no menu. |
| `claude/banco_v1912261657.sql` | Estrutura do banco online multiempresa (tabelas, regras de acesso e funções). |
| `claude/auditoria_v1912261626.md` | Auditoria de segurança anterior e plano de produção. |

---

## 5. Índice de funções JS

Funções com nome, por arquivo. Funções anônimas (cliques e callbacks) não entram; auxiliares internas aparecem junto da função principal. 🌐 = disponível para todos os módulos.

### 5.1 `nucleo.js` (todas 🌐)

**Utilitários**

| Função | Para que serve |
|---|---|
| `gid` | Busca um elemento pelo id. |
| `b64` / `unb64` | Converte bytes em Base64 e de volta. |
| `temCripto` | Diz se o navegador tem WebCrypto. |
| `moeda` | Formata valor em R$. |
| `esc` | Neutraliza HTML no texto (contra XSS). |
| `chavePublicaSegura` | Recusa chave secreta do Supabase. |
| `ehHttps` | Confere se a URL é HTTPS. |
| `mostrarAlerta` | Mostra aviso por 5 segundos. |
| `baixar` | Baixa um texto como arquivo. |
| `comprimirImagem` | Reduz a imagem e converte para WebP/JPEG. |
| `normalizar` | Padroniza catálogo, clientes e configurações. |
| `listarCategorias` | Lista as categorias em uso. |

**Banco local e criptografia**

| Função | Para que serve |
|---|---|
| `dbOuvirVersao` | Fecha o banco se outra aba o atualizar. |
| `inicializarDB` | Abre/cria o banco `erp_abp`. |
| `cxAleat` | Gera bytes aleatórios. |
| `cxCifrar` / `cxCifrarTexto` / `cxDecifrar` | Cifra e decifra um registro. |
| `cxEmbrulhar` / `cxDesembrulhar` | Protege e recupera a chave de dados. |
| `cxNovoDek` | Cria a chave de dados AES-256. |
| `cxAbrir` | Coloca as chaves na sessão. |
| `cxReembrulhar` | Protege a chave de dados com a nova senha. |
| `cxMigrar` | Cifra registros que ficaram em texto puro. |
| `cxTemCifrado` | Diz se já há registro cifrado. |
| `rawGet` / `rawTodos` / `rawGravar` | Leitura e gravação bruta. |
| `regLer` / `regGravar` / `regApagar` | Lê, grava (cifrado) e apaga registro principal. |
| `lerTabela` | Lê e decifra uma store inteira. |
| `ctxGravar` / `ctxApagar` | Grava (cifrado) e apaga na store `contexto`. |
| `dbLimparTudo` / `auxApagarTudo` | Apaga o banco principal e os das conversas e do rascunho. |
| `carregarDoIndexedDB` / `salvarNoIndexedDB` | Carrega e salva o catálogo. |
| `carregarFin` / `salvarFin` / `finPartes` / `finVazio` | Carregam e salvam o financeiro, dividido por mês. |

**Estoque**

| Função | Para que serve |
|---|---|
| `hashPedido` | Código de conferência do pedido. |
| `turnoAberto` | Acha o turno aberto neste aparelho. |
| `novoId` | Id numérico único. |
| `carimbo` / `nomeVersao` | Nome de arquivo no padrão `nome_vDDMMAAHHMM.tipo`. |
| `fmtData` / `fmtTel` / `rotuloStatus` | Formatam data, telefone e situação do pedido. |
| `vendaValida` | Diz se a venda não foi cancelada. |
| `dataLocal` / `hojeISO` / `dataHoraFuso` | Datas no horário do aparelho. |
| `estoqueDe` | Saldo de um produto. |
| `movEstoque` | Registra entrada ou saída. |
| `baixarEstoque` | Movimenta o estoque de vários itens. |

**Login, bloqueio e biometria**

| Função | Para que serve |
|---|---|
| `derivar` | Transforma a senha em verificador e chave. |
| `trocarSenhaSegura` | Troca a senha com segurança, numa única gravação. |
| `lkLer` / `lkGravar` | Lê e grava as tentativas erradas. |
| `lockAplicarEspera` | Aplica a espera após erro de senha. |
| `lockModo` | Alterna entre criar senha e entrar. |
| `exigirLogin` | Segura o início até haver login. |
| `lockEnviar` | Valida ou cria a senha. |
| `concluirLogin` | Finaliza a entrada e recarrega os dados. |
| `bloquear` | Tranca o painel e limpa a sessão. |
| `lockEsqueci` | Apaga o banco se a senha foi perdida. |
| `iniciarInatividade` (`rearmar`) | Bloqueia após 5 minutos parado. |
| `bioChave` / `bioPrf` | Obtém a chave a partir da biometria. |
| `bioAtivar` / `bioEntrar` | Ativa a biometria e entra com ela. |
| `bioMenu` / `bioBotoes` | Liga/desliga pelo menu e atualiza os botões. |
| `iaAtividadeIniciar` / `iaAtividadeFinalizar` | Pausa e retoma o bloqueio enquanto a IA trabalha. |

**Navegação**

| Função | Para que serve |
|---|---|
| `alternarMenu` / `fecharMenu` | Abre e fecha o menu lateral. |
| `barraAgente` | Abre Chat, Config ou Fontes pela barra. |
| `mostrarAba` (`falhou`) | Roteador: desenha a tela e trata erro do módulo. |
| `garantirAbaUnica` (`tentar`) | Evita duas abas no mesmo banco. |
| `avisoAbaDupla` | Tela de aviso de aba duplicada. |

### 5.2 `mod_01_avisos.js`

| Função | Para que serve |
|---|---|
| `executarSeguro` | Chama função de outro módulo só se ela existir. |
| `ERP_MODULOS.avisos.desenhar` | Desenha a tela de avisos. |

### 5.3 `mod_02_configs.js`

| Função | Para que serve |
|---|---|
| `salvarConfigsGerais` | Salva Mercado Pago, tema e console. |
| `alterarSenhaLocal` | Tela de troca de senha; usa `trocarSenhaSegura`. |
| `apagarBancoLocal` | Oferece backup e apaga o banco. |
| `montarBackup` | Monta o backup, sem a senha. |
| `exportarBackup` 🌐 | Baixa o backup em JSON. |
| `anexoValido` | Aceita só anexo de imagem ou PDF. |
| `limparFin` / `limparItens` / `limparCatalogo` / `limparRemovidos` | Conferem cada registro do backup antes de importar. |
| `mesclarContextos` | Junta Fontes e anexos do backup sem repetir. |
| `limparLancamento` / `mesclarLancamentos` | Confere e mescla as contas do Controle de Caixa. |
| `mesclarBackupTexto` | Mescla o backup com os dados atuais. |
| `mesclarBackupArquivo` | Lê o arquivo escolhido e mescla. |
| `baixarExemploUnificado` 🌐 | Baixa dados de exemplo. |
| `ERP_MODULOS.configs.desenhar` | Desenha a tela de configurações. |

### 5.4 `mod_03_agente.js`

**Conexões e preferências**

| Função | Para que serve |
|---|---|
| `iaUrlOk` | Aceita HTTPS ou localhost. |
| `iaCategoriaModelo` / `iaRotuloCategoria` / `iaTipoDe` | Classifica o modelo e dá o nome da categoria. |
| `iaBloqueada` | Diz se a conexão está em pausa. |
| `iaStatus` | Mostra o estado no chat. |
| `iaCarregarOpts` / `iaSalvarOpts` | Lê e salva preferências. |
| `iaAtualizarControlesBarra` | Alterna Enviar/Parar. |
| `iaMigrarSkillsLegado` | Converte skills antigas em Fontes. |
| `iaCarregarHubInterno` / `iaCarregarHub` / `iaSalvarHub` | Carrega (sem duplicar) e salva as conexões. |
| `iaObterConexaoAtiva` | Conexão em uso. |
| `iaListarTodosModelos` | Pede ao provedor a lista de modelos. |
| `iaSalvarConexao` | Cria conexões a partir da chave. |

**Fontes, Skills e editor**

| Função | Para que serve |
|---|---|
| `iaCarregarFontes` | Lê as Fontes do banco. |
| `iaSincronizarEditor` | Avisa um editor externo, se existir. |
| `iaGravarFonteRegistro` / `iaExcluirFonteRegistro` | Grava e exclui uma Fonte. |
| `iaLimparFonteForm` | Limpa o formulário. |
| `iaEdtSalvarEstado` / `iaEdtDesfazer` / `iaEdtResetar` | Histórico do editor. |
| `iaEdtIgnorarCase` | Lê a opção de ignorar maiúsculas. |
| `iaEdtOcorrencias` / `iaEdtProxima` | Acha todas as ocorrências e a próxima. |
| `iaEdtRolarPara` | Rola até o trecho. |
| `iaEdtAtualizarInfo` / `iaEdtAgendarInfo` | Contador de ocorrências. |
| `iaEdtBuscarBloco` / `iaEdtSubstituirBloco` / `iaEdtSubstituirTodos` | Busca, troca uma ou troca todas. |
| `iaSalvarFonteNoBanco` | Salva o texto do editor. |
| `iaCarregarFonteParaEdicao` | Abre uma Fonte no editor. |
| `iaAlternarFonteAtiva` | Liga/desliga a Fonte para a IA. |
| `iaRemoverFonte` | Exclui com confirmação. |
| `iaFontesFiltradas` / `iaFontesVisiveis` / `iaFontesSelecionadas` | Fontes filtradas, na tela e marcadas. |
| `iaEhTextoValido` | Recusa arquivo binário. |
| `iaImportarArquivosFontes` | Importa vários arquivos. |
| `iaFontesAtualizarContagem` / `iaFontesMarcarVisiveis` | Conta e marca. |
| `iaFontesAtivarSelecionadas` | Liga/desliga as marcadas. |
| `iaExcluirFontesLote` / `iaFontesApagarSelecionadas` | Apaga em lote. |
| `iaFontesBaixarSelecionadas` | Baixa as marcadas em `.md`. |
| `iaNomePadrao` | Data e hora; nome no padrão de versão. |
| `iaExtDeLang` / `iaBaixarTexto` | Extensão da linguagem; baixa texto. |
| `iaRenderizarFontesLista` | Desenha a lista. |

**Impressão e código**

| Função | Para que serve |
|---|---|
| `iaImpSrcOk` | Aceita só imagem segura. |
| `iaImpTextoHtml` | Converte texto em HTML de impressão. |
| `iaImpImagensFonte` | Junta as imagens da Fonte. |
| `iaImprimirHTML` / `iaImprimirFonte` | Imprime HTML ou uma Fonte. |
| `iaAcaoCodigo` | Copia/baixa bloco de código. |

**Montagem do contexto**

| Função | Para que serve |
|---|---|
| `iaPartirTexto` | Divide texto grande. |
| `iaNorm` / `iaTermos` / `iaPerguntaAmpla` | Remove acentos, extrai termos, detecta pergunta ampla. |
| `iaSelecionarTrechosFontes` (`bateTitulo`) | Escolhe trechos relevantes. |
| `agenteSnapshot` | Resumo da loja para a IA. |
| `ERP_IA_registrarExtrator` 🌐 | Permite que um módulo receba dados extraídos. |
| `iaExtrairBlocos` | Lê os dados extraídos da resposta. |
| `iaMontarSystemPrompt` | Monta as instruções enviadas. |

**Chamada à IA**

| Função | Para que serve |
|---|---|
| `iaFetchComTimeout` (`onAbort`) | Requisição com limite de tempo. |
| `iaChamarProvedor` | Fala com o provedor escolhido. |
| `iaMarcarBloqueio` | Pausa conexão com erro. |
| `iaLimiteCtx` / `iaTamanhoPayload` | Limite do modelo e tamanho do pedido. |
| `iaChamarComFallback` | Tenta outra conexão em caso de erro. |
| `iaCompletarResposta` (`cercas`) | Continua resposta cortada. |

**Voz**

| Função | Para que serve |
|---|---|
| `iaPararVoz` / `iaAlternarPausaVoz` | Para; pausa ou continua. |
| `iaVozPartir` (`fechar`, `empurrar`) | Divide o texto em frases. |
| `iaVozBotoesHtml` / `iaVozAtualizarBotoes` | Botões e barra de leitura. |
| `iaVozVelAtual` / `iaVozFmtVel` / `iaVozRotulo` | Velocidade e progresso. |
| `iaVozFalarParte` (`proximo`) / `iaVozReiniciarFala` | Fala o trecho; recomeça. |
| `iaVozMudarVelocidade` / `iaVozIrPara` | Troca velocidade e posição. |
| `iaLerMensagem` | Lê uma mensagem em voz alta. |

**Anexos e áudio**

| Função | Para que serve |
|---|---|
| `iaMd` | Converte Markdown em HTML seguro. |
| `iaInserirTextoNoCampo` | Põe o texto do arquivo na mensagem. |
| `iaAdicionarArquivos` | Recebe imagem, PDF, áudio ou texto. |
| `iaMimeAudio` / `iaLerBase64` / `iaBytesParaB64` / `iaB64ParaBlob` | Tipo do áudio e conversões. |
| `iaNovoAnexoAudio` / `iaLiberarAnexos` | Cria anexo de áudio; libera memória. |
| `iaWavBytes` (`txt`) | Gera o arquivo WAV. |
| `iaRecTempo` / `iaRenderizarRec` | Tempo e barra de gravação. |
| `iaGravarIniciar` / `iaGravarParar` | Inicia e encerra a gravação. |
| `iaAnexosMsgHtml` / `iaRenderizarAnexos` | Anexos na mensagem e pendentes. |

**Conversas salvas**

| Função | Para que serve |
|---|---|
| `iaDataHoraPadrao` | Data e hora por extenso. **Sem uso.** |
| `iaCercaSegura` | Protege texto com blocos de código. |
| `iaConvCifrar` / `iaConvDecifrar` / `iaConvMigrar` / `iaConvPedido` | Cifram, abrem e convertem conversas antigas; leem o banco. |
| `iaConvAbrirDb` / `iaConvNovoMid` / `iaMsgTemMidia` | Banco das conversas, id de mídia, detecção de mídia. |
| `iaConvPersistirAgora` / `iaConvDescarregar` / `iaConvAgendar` | Grava já, em fila ou com atraso. |
| `iaConvLerConversa` / `iaConvReconstruir` / `iaConvRestaurar` | Lê, remonta e restaura. |
| `iaConvCarregarIds` / `iaConvVarrerOrfas` | Lista conversas; limpa mídias soltas. |
| `iaConvGuardarParaFonte` / `iaConvApagarFonte` / `iaConvAbrirDaFonte` | Guarda, apaga e reabre conversa de uma Fonte. |
| `iaSalvarConversaFonte` | Salva a conversa como Fonte. |

**Chat e telas**

| Função | Para que serve |
|---|---|
| `iaInjetarEstilos` / `iaAjustarEditor` | Estilos do chat; altura do editor. |
| `iaPararProcesso` | Interrompe a resposta. |
| `iaAcoesHtml` / `iaEditorHtml` / `iaRenderizarChat` | Botões, editor e conversa. |
| `iaCopiarTexto` (`ok`, `fallback`) | Copia texto. |
| `iaAcaoMensagem` | Copiar, editar, reexecutar, salvar, apagar, cadastrar. |
| `iaEnviarMensagem` | Envia a pergunta e mostra a resposta. |
| `iaChatAberto` / `iaAbrirChat` / `iaFecharChat` | Estado, abrir e fechar. |
| `iaMarcarBarra` / `iaMostrarTela` | Botão ativo; Config ou Fontes. |
| `agenteIr` 🌐 / `agenteAoTrocarAba` 🌐 | Navega no agente; reage à troca de tela. |
| `garantirChatFlutuante` | Cria o painel do chat. |
| `iaRenderizarSeletorConexoes` / `iaRenderizarConfigHub` | Lista de conexões. |
| `iaEditarConexao` / `iaCancelarEdicao` / `iaUrlLiberada` | Editam uma conexão; conferem se o endereço é permitido. |
| `agenteAoBloquear` 🌐 | Ao bloquear, para voz e microfone e limpa a memória. |
| `ERP_MODULOS.agente.desenhar` (`preencherPadrao`) | Desenha a tela; preenche o provedor. |

#### Parte 2: Supabase

| Função | Para que serve |
|---|---|
| `sbBase` / `sbHead` / `sbFetch` | Endereço, cabeçalhos e chamadas ao Supabase. |
| `nuvemLogin` | Entra no Supabase. |
| `gz` / `gunz` | Compacta e descompacta. |
| `chaveArq` | Deriva a chave do backup na nuvem. |
| `cifrarArq` / `decifrarArq` | Cifra e decifra o arquivo CBK1. |
| `senhaBkp` | Valida a senha do backup. |
| `nuvemEnviar` / `nuvemListar` / `nuvemMesclar` | Envia, lista e mescla backups na nuvem. |
| `tipoConexao` | Tipo da conexão de IA. |
| `agCarregarHub` | Lê as conexões de IA salvas. |
| `copiarTextoSeguro` | Copia com alternativa para navegador antigo. |
| `agRefDeUrl` / `agLinkSupabase` | Extrai o projeto da URL e monta o link do painel. |
| `agSb` / `agHeaders` | Junta URL e chave; monta cabeçalhos. |
| `agNovoTokenTexto` / `agGarantirToken` / `agNovoToken` | Gera, garante e troca o token de sincronização. |
| `agSqlTexto` / `agBaixarSql` / `agCopiarSql` | Monta, baixa e copia o SQL v4. |
| `agConexoesValidas` / `agConexaoAtual` | Conexões aceitas e a escolhida. |
| `agPreencherConexoes` / `agEscolherConexao` | Preenche a lista e aplica a escolha. |
| `agCopiarNomeSecret` / `agCopiarSomenteChave` / `agCopiarComandoChave` | Copia nome do segredo, chave ou comandos. |
| `agOpcoesParaTexto` | Converte opções do produto em texto. |
| `agSalvarConfig` | Salva o atendente e a agenda. |
| `agSincronizarCatalogo` | Envia produtos, serviços e agenda ao Supabase. |
| `agAtivarESincronizarERetestar` | Liga, envia e testa de novo. |
| `agAplicarModeloRecomendado` | Usa o modelo recomendado. |
| `agIrParaCredenciaisSb` | Rola até os campos do Supabase. |
| `agDetalheHttp` / `agBtnEstilo` | Detalhe do erro HTTP e estilo dos botões. |
| `agTestarSupabase` (`add`) | Diagnóstico de 6 passos. |
| `agGerarConfigPublica` | Gera o código para outro site. |
| `copiarTexto` / `copiarTpl` / `baixarTpl` | Copia campo; copia ou baixa modelo. |
| `obterTplAtualizado` | Devolve o modelo pedido. |
| `agPreencherTela` | Preenche a tela com o que está salvo. |
| `AG_ACOES` / `agLigarEventos` | Mapa de ações e clique dos botões. |
| `agCartaoHtml` | HTML do cartão do atendente. |

**Código guardado como modelo dentro do arquivo** (roda fora do app)

| Função | Para que serve |
|---|---|
| Edge Function: `json`, `lerJson` | Responde JSON; extrai JSON do texto da IA. |
| Edge Function: `chamarIA` | Chama Gemini ou provedor compatível. |
| Edge Function: `formatarLojaInfo` | Transforma dados da loja em texto. |
| Edge Function: `Deno.serve` | Atende o chat, o ping e o teste. |
| `chat.js`: `hdr`, `sessao` | Cabeçalhos e id da conversa. |
| `chat.js`: `carregarCatalogo` | Busca o catálogo público. |
| `chat.js`: `hashPedido` (`c`) | Código de conferência do pedido. |
| `chat.js`: `bolha`, `enviar` | Mostra balão e envia mensagem. |
| `chat.js`: `montarMensagemWhatsApp`, `montarSolicitacaoWhatsApp`, `botaoWhats` | Monta textos e botão do WhatsApp. |

### 5.5 `mod_05_loja.js`

| Função | Para que serve |
|---|---|
| `atualizarPrevia` | Mostra ou esconde a prévia. |
| `trocarImagem` / `removerImagem` | Troca e remove banner/logo. |
| `salvarDadosLoja` | Salva os dados da loja. |
| `ERP_MODULOS.cfg.desenhar` | Desenha a tela. |

### 5.6 `mod_06_produtos.js`

| Função | Para que serve |
|---|---|
| `carregarZXing` | Carrega o leitor alternativo. |
| `garantirModalScan` / `mostrarScan` / `fecharScanner` / `scanOk` | Janela da câmera e resultado. |
| `abrirScanner` 🌐 | Lê código de barras/QR. |
| `parseOpcoes` / `opcoesPrev` | Interpreta e pré-visualiza as opções. |
| `vencHtml` | Mostra a validade. |
| `montarFiltroCategorias` / `preencherCategoriasExistentes` | Listas de categorias. |
| `renderizarLista` | Lista de produtos. |
| `mostrarModalProduto` / `abrirModalNovo` / `editarProduto` | Formulário do produto. |
| `tratarFotoProduto` | Processa a foto. |
| `salvarProduto` / `excluirProduto` | Salva e exclui. |
| `agruparVariacoes` (`norm`) | Junta tamanhos em um item. |
| `importarXMLNota` (`tx`) | Lê XML de NF-e. |
| `nfRender` (`cel`) / `nfAplicarMargem` / `nfSalvar` (`v`) | Mostra, aplica margem e grava a nota. |
| `ERP_MODULOS.catalogo.desenhar` | Desenha a tela. |

### 5.7 `mod_07_pdv.js`

| Função | Para que serve |
|---|---|
| `brNum` | Lê número brasileiro. |
| `clienteDoPedido` (`nm`) / `clientePdv` | Acha ou cria o cliente. |
| `resolverItem` | Confere produto, opções e preço. |
| `validarPedido` (`g`) | Valida a mensagem do WhatsApp. |
| `registrarPedido` | Envia o pedido para Entregas. |
| `pdvTotal` / `pdvAchar` / `pdvBuscar` | Total e busca. |
| `pdvAdd` / `pdvEscolher` / `pdvIncluir` / `pdvQtd` | Adiciona item, abre opções e preço combinado, muda quantidade. |
| `pdvQtdDe` / `pdvTemEstoque` | Confere o estoque durante a venda. |
| `pdvPeso` / `pdvPesoUI` | Calcula e mostra o peso. |
| `pdvRender` | Atualiza a venda. |
| `pdvFinalizar` | Registra a venda e baixa o estoque. |
| `registrarSangria` | Registra saída de dinheiro. |
| `ERP_MODULOS.pdv.desenhar` | Desenha a tela. |

### 5.8 `mod_08_entregas.js`

| Função | Para que serve |
|---|---|
| `statusDe` | Situação do pedido. |
| `atualizarBadgeMenu` | Quantidade em aberto no menu. |
| `alterarPedido` | Muda, salva e redesenha. |
| `confirmarEntrega` / `confirmarRecebimento` / `cancelarPedido` | Etapas do pedido. |
| `entRender` | Lista com filtros. |
| `ERP_MODULOS.ent.desenhar` | Desenha a tela. |

### 5.9 `mod_09_financeiro.js`

| Função | Para que serve |
|---|---|
| `somaForma` / `somaSaidas` / `somaEntregas` / `somaTotal` | Somas por pagamento, sangria, entregas em dinheiro e total. |
| `xe` | Protege texto no XML. |
| `abrirTurno` / `fecharTurno` / `assumirTurno` | Abre, fecha ou assume o turno. |
| `cancelarVenda` | Cancela a venda e devolve estoque e dinheiro. |
| `finDados` (`dentro`) | Filtra por período. |
| `finLinhas` (`L`, `lin`, `btn`, `mk`) | Monta as linhas da tela. |
| `imprimirHTML` / `imprimirCupom` 🌐 / `imprimirPeriodo` (`tab`) | Impressões. |
| `exportarXMLFiltrado` (`dig`) | XML para conferência. |
| `finRender` | Atualiza a tela. |
| `ERP_MODULOS.fin.desenhar` | Desenha a tela. |

### 5.10 `mod_10_clientes.js`

| Função | Para que serve |
|---|---|
| `resumoCliente` | Quantidade, total e última compra. |
| `clienteAbrir` / `clienteFechar` | Abre e fecha a ficha. |
| `clienteSalvar` / `clienteExcluir` | Salva e exclui. |
| `clienteWhats` | Abre o WhatsApp. |
| `clientesRender` | Lista com busca. |
| `ERP_MODULOS.clientes.desenhar` | Desenha a tela. |

### 5.11 `mod_11_gerador.js`

| Função | Para que serve |
|---|---|
| `criarConsoleMobile` (`montar`, `espelhar`) | Log na tela do catálogo (teste). |
| `lerCodigo` (`fim`, `erro`, `laco`, `go`) | Leitor de código incluído no catálogo. |
| `iniciarWidgetIA` (`hdr`, `sessao`, `bolha`, `enviar`, `msgPedido`, `msgSolicitacao`, `botaoWhats`) | Chat de IA do catálogo. |
| `lerFotoPosicao` / `lerFormOpcoes` | Lê posição da foto e opções. |
| `salvarPreferencias` | Salva a personalização. |
| `atualizarPreviaCard` | Prévia do cartão. |
| `dadosPublicos` | Separa o que pode ser público. |
| `gerarCatalogoPersonalizado` 🌐 (como `exportarHTMLCompleto`) | Gera e baixa o catálogo. |
| `ERP_MODULOS.gerador.desenhar` | Desenha a tela. |

**Funções dentro do catálogo gerado** (por `mod_11`)

| Função | Para que serve |
|---|---|
| `$`, `R`, `h`, `prod`, `lab` | Elemento, moeda, criar elemento, produto, nome. |
| `toast` | Aviso rápido. |
| `cuPreco`, `cuNome`, `cuSpec` | Preço, nome e código do item personalizado. |
| `total`, `count`, `upd`, `lista`, `linhaS` | Total, quantidade, botão e sacola. |
| `chips`, `grid` | Categorias e produtos. |
| `czSel`, `czUp`, `abrirCustom` | Tela de personalização. |

### 5.12 `mod_12_controlecaixa.js`

| Função | Para que serve |
|---|---|
| `garantirArray` | Garante a lista de lançamentos. |
| `somarMeses` | Datas das parcelas. |
| `gerarParcelas` | Cria as parcelas. |
| `statusVisual` / `validarForm` | Situação na tela; valida o formulário. |
| `formatoDeArquivo` / `tamanhoLegivel` | Tipo e tamanho do arquivo. |
| `caixaProcessarArquivo` | Comprime imagem ou lê PDF. |
| `salvarAnexo` / `trocarAnexo` / `carregarAnexo` | Guarda, troca e lê anexo. |
| `dataUrlParaBlob` | Converte o anexo para abrir. |
| `caixaRascAbrirDb` / `caixaRascColeta` / `caixaRascLer` / `caixaRascApagar` | Banco e leitura do rascunho. |
| `caixaRascSalvarAgora` / `caixaRascDescarregar` / `caixaRascAgendar` | Gravação automática do rascunho. |
| `caixaRascRestaurar` / `caixaDescartarRascunho` / `caixaRascMigrar` | Restaura, descarta ou cifra rascunho antigo. |
| `caixaAtualizarStatusAnexo` | Nome do anexo pendente. |
| `caixaSalvarNovo` / `caixaDarBaixa` / `caixaAnexar` / `caixaExcluir` | Cria, paga, anexa comprovante e exclui. |
| `caixaAbrirScanner` / `caixaCopiarCodigo` | Lê e copia o código. |
| `caixaLimparForm` | Limpa o formulário. |
| `caixaFiltrados` / `linhaHtml` / `caixaRender` | Filtra e desenha a lista. |
| `caixaVerAnexo` | Abre o anexo. |
| `caixaRegistrarDeExtracao` | Grava o que a IA leu, após confirmação. |
| `ERP_MODULOS.caixa.desenhar` | Desenha a tela. |

### 5.13 `mod_13_dashboard.js`

| Função | Para que serve |
|---|---|
| `somarDias` / `estadoData` | Datas e situação do vencimento. |
| `calcularVencendo` | Contas e produtos vencendo. |
| `produtosEstoqueBaixo` | Produtos no mínimo ou abaixo. |
| `resumoTexto` / `painelResumoVencimentos` 🌐 | Resumo que o agente lê. |
| `cardHtml` / `linhaLancHtml` / `linhaProdHtml` / `linhaEstoqueHtml` / `avisosCompactoHtml` | Partes da tela. |
| `ERP_MODULOS.dashboard.desenhar` | Desenha o painel. |

### 5.14 `sw.js`

Não tem funções com nome; tem três eventos.

| Evento | Para que serve |
|---|---|
| `install` | Guarda os arquivos do app no cache. |
| `activate` | Apaga caches antigos. |
| `fetch` | Busca na rede e usa o cache se falhar. |

---

## 6. Funções do banco (SQL)

Arquivo `claude/banco_v1912261657.sql`.

| Função | Para que serve |
|---|---|
| `criar_empresa` | Cria empresa, filial, dono e período de teste. |
| `registrar_venda` | Grava venda, itens e estoque de uma vez. |
| `exportar_cliente` / `anonimizar_cliente` | Direitos do titular (LGPD). |
| `private.papel` / `private.pode_filial` / `private.assinatura_ok` | Papel, acesso à filial e assinatura. |
| `private.tg_ins` / `tg_ins_v` / `tg_upd` / `tg_upd_emp` | Datas, autor e versão automáticos. |
| `private.tg_imutavel` / `tg_bloqueia_truncate` | Impedem alterar ou apagar históricos. |
| `private.tg_auditoria` | Registra as mudanças. |
| `private.tg_membros_upd` | Garante ao menos um dono. |
| `private.tg_vendas_upd` / `tg_vendas_cancel` | Só permite cancelar; devolve estoque. |
| `private.tg_turnos_upd` | Turno fechado não muda. |
| `private.tg_propostas_ins` / `tg_propostas_upd` | Regras das propostas da IA. |

O SQL v4 do atendente (dentro do `mod_02`) cria outras três: `ia_registrar_uso`, `catalogo_sincronizar` e `ia_fechar_pedido`.

---

## 7. Checklist de tarefas

Atualizado em 23/12/2026. Os códigos (A1, M1, D1, B1…) são os do relatório da auditoria, guardado fora deste repositório. Para marcar uma tarefa como feita, troque `[ ]` por `[x]`.

> ✅ Etapa 2 concluída. Mesmo assim, faça backup todos os dias: os dados ficam só no aparelho.

### Feito

- [x] Conta do GitHub renomeada e site no ar: <https://aristidesbpcaixa.github.io/>
- [x] Módulos `mod_05` a `mod_13`, `sw.js` e `manifest.webmanifest` enviados
- [x] Nome novo no README

### Etapa 1: acabamento do site

- [x] Criar e enviar os 3 ícones novos (aristidesbp caixa com gráfico) e a logo na entrada e no menu
- [x] Trocar "ERP_ABP" por "aristidesbp_caixa" nas telas e no app instalado, sem mudar o nome interno do banco, para não perder dados
- [x] Remover o Console e a chamada ao `style.css`, que não existia (M23, B1)
- [x] Incluir `mod_12` e `mod_13` na lista offline do `sw.js`
- [x] Tirar o relatório de falhas do README público

### Etapa 2: urgente, antes de usar dados reais

- [x] Troca de senha que pode deixar os dados ilegíveis (A1)
- [x] Restauração que perde lançamentos e anexos (A2, A3)
- [x] Botão "Fazer backup agora" do Painel, que dá erro (A4)
- [x] Conversas do agente e rascunho do caixa sem criptografia (A5)
- [x] Observação e troco que não chegam no pedido (A6)
- [x] Entrega em dinheiro fora do caixa (A7)
- [x] Backup adulterado que executa código (A8)

### Etapa 3: correções do dia a dia

- [x] Data errada após as 21h (M1, M2)
- [x] Caixa e PDV: turno, estoque, cancelamento e baixa (M4 a M13)
- [x] Produtos e catálogo (M14 a M19)
- [x] Agente, backup e segurança (M3, M20 a M22, M25 a M27, M29)
- [x] Botões invisíveis (M24)
- [x] Ajustes menores (B2 a B12)

### Etapa 4: banco online e vários usuários

- [ ] Ajustar tabelas e regras do Supabase (D2 a D5, M28)
- [ ] Login, sincronização e tempo real (D1)
- [ ] Chaves de IA protegidas no servidor (A9, A10)
- [ ] Agente de IA como funcionário

### Etapa 5: vender o sistema

- [ ] Telas de LGPD: consentimento, exportação e exclusão de dados (M30)
- [ ] Site de vendas e cobrança por assinatura
- [ ] Teste completo com dados fictícios
- [ ] Apps Android e iOS
