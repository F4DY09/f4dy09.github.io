# aristidesbp_caixa

> Documentação do projeto · versão `v2312261002` · nome anterior: ERP_ABP (o projeto no Supabase ainda usa esse nome)

O **aristidesbp_caixa** é um sistema de gestão para comércio em geral (lojas, lanchonetes, prestadores de serviço) que roda direto no navegador do celular, tablet ou computador. Ele funciona **sem internet**, pode ser instalado como aplicativo (PWA) e guarda os dados no próprio aparelho, protegidos por senha.

**Para que serve:** cadastrar produtos e serviços, vender no balcão, receber pedidos do WhatsApp, controlar entregas, estoque, caixa e contas, publicar um catálogo online e usar um agente de inteligência artificial como ajudante.

## Sumário

1. [O que o sistema faz](#1-o-que-o-sistema-faz)
2. [Tecnologias usadas](#2-tecnologias-usadas)
3. [Como funciona por dentro](#3-como-funciona-por-dentro)
4. [Índice de arquivos](#4-índice-de-arquivos)
5. [Índice de funções JS](#5-índice-de-funções-js)
6. [Funções do banco (SQL)](#6-funções-do-banco-sql)
7. [Relatório de problemas encontrados](#7-relatório-de-problemas-encontrados)
8. [Checklist de tarefas](#8-checklist-de-tarefas)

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

- O `index.html` é a **casca**: login, criptografia, banco local, menu e roteador. Cada tela é um módulo que se registra em `window.ERP_MODULOS.<nome> = { desenhar(root) }` e é aberta por `mostrarAba("<nome>")`.
- Registros da store `CatalogoStore`:

| id | Conteúdo |
|---|---|
| 1 | Produtos, clientes e configurações |
| 2 | Vendas, pedidos, turnos, sangrias, movimentos de estoque e lançamentos |
| 4 | Verificador da senha e chave de dados embrulhada |
| 5 | Biometria |
| 10 | Atendente virtual do catálogo |
| 11 | Conexões de IA (com as chaves de API) |

- A store `contexto` guarda as Fontes/Skills do agente **e** os anexos do Controle de Caixa.
- **Para rodar:** publicar todos os arquivos na mesma pasta, em HTTPS ou `localhost`. Abrir por arquivo ou por endereço IP não libera todos os recursos.

---

## 4. Índice de arquivos

O projeto tem 21 arquivos.

| Arquivo | Para que serve |
|---|---|
| `index.html` | Casca do sistema: estilos, tela de bloqueio, barra inferior, menu, núcleo, roteador e uma cópia do módulo de avisos. |
| `mod_01_avisos.js` | Tela de avisos (backup, sincronização, responsabilidade, contato). **Não é carregado**: o `index.html` usa a cópia interna. |
| `mod_02_configs.js` | Configurações, senha, backup local e na nuvem, mesclagem e assistente do atendente virtual no Supabase. |
| `mod_03_agente.js` | Agente de IA: conexões, chat, Fontes/Skills, anexos, áudio, voz e conversas salvas. |
| `mod_04_console.js` | Console de desenvolvimento no celular. **Remover na versão do cliente.** |
| `mod_05_loja.js` | Dados da loja: identidade, contato, Pix, dados fiscais, banner e logo. |
| `mod_06_produtos.js` | Produtos, opções, leitor de código, NF-e de compra e gerador simples de catálogo. |
| `mod_07_pdv.js` | Venda de balcão, validação de pedidos do WhatsApp, peso e sangria. |
| `mod_08_entregas.js` | Entregas, recebimentos e cancelamento de pedidos. |
| `mod_09_financeiro.js` | Turnos, resumo por período, cupom, impressão e XML de conferência. |
| `mod_10_clientes.js` | Cadastro e histórico de clientes. |
| `mod_11_gerador.js` | Gerador personalizado do catálogo público, com IA opcional. |
| `mod_12_controlecaixa.js` | Contas a pagar/receber, parcelas, anexos, rascunho automático e leitura por IA. |
| `mod_13_dashboard.js` | Painel com vencimentos, estoque baixo, saldo e turno. |
| `sw.js` | Service Worker: rede primeiro, cache quando não há internet. |
| `manifest.webmanifest` | Nome, cores e ícones para instalar como aplicativo. |
| `icon-192.png` | Ícone 192×192. |
| `icon-512.png` | Ícone 512×512. |
| `icon-512-maskable.png` | Ícone 512×512 adaptável ao formato do Android. |
| `claude/banco_v1912261657.sql` | Estrutura do banco online multiempresa (tabelas, regras de acesso e funções). |
| `claude/auditoria_v1912261626.md` | Auditoria de segurança anterior e plano de produção. |

---

## 5. Índice de funções JS

Funções com nome, por arquivo. Funções anônimas (cliques e callbacks) não entram; auxiliares internas aparecem junto da função principal. 🌐 = disponível para todos os módulos.

### 5.1 `index.html` (núcleo, todas 🌐)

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
| `cxCifrar` / `cxDecifrar` | Cifra e decifra um registro. |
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
| `dbLimparTudo` | Esvazia o banco `erp_abp`. |
| `carregarDoIndexedDB` / `salvarNoIndexedDB` | Carrega e salva o catálogo. |
| `carregarFin` / `salvarFin` | Carrega e salva os dados financeiros. |

**Estoque**

| Função | Para que serve |
|---|---|
| `estoqueDe` | Saldo de um produto. |
| `movEstoque` | Registra entrada ou saída. |
| `baixarEstoque` | Movimenta o estoque de vários itens. |

**Login, bloqueio e biometria**

| Função | Para que serve |
|---|---|
| `derivar` | Transforma a senha em verificador e chave. |
| `trocarSenhaSegura` | Troca a senha com segurança. **Nenhuma tela usa.** |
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

### 5.2 `mod_01_avisos.js` (e cópia no `index.html`)

| Função | Para que serve |
|---|---|
| `executarSeguro` | Chama função de outro módulo só se ela existir. |
| `ERP_MODULOS.avisos.desenhar` | Desenha a tela de avisos. |

### 5.3 `mod_02_configs.js`

| Função | Para que serve |
|---|---|
| `salvarConfigsGerais` | Salva Mercado Pago, tema, console e Supabase. |
| `alterarSenhaLocal` | Troca a senha do painel (ver A1). |
| `apagarBancoLocal` | Oferece backup e apaga o banco. |
| `filtrarRegistrosBackup` | Escolhe o que entra no backup; a senha nunca entra. |
| `exportarBackup` 🌐 | Baixa o backup em JSON. |
| `gravarContexto` | Grava uma Fonte importada. |
| `mesclarContextos` | Junta Fontes do backup sem repetir. |
| `mesclarBackupTexto` | Mescla o backup com os dados atuais. |
| `mesclarBackupArquivo` | Lê o arquivo escolhido e mescla. |
| `baixarExemploUnificado` 🌐 | Baixa dados de exemplo. |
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
| `ERP_MODULOS.configs.desenhar` | Desenha a tela de configurações. |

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
| `iaCarimbo` / `iaNomePadrao` | Data e hora; nome no padrão de versão. |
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
| `aguardarLogin` | Carrega o agente após o login. |
| `ERP_MODULOS.agente.desenhar` (`preencherPadrao`) | Desenha a tela; preenche o provedor. |

### 5.5 `mod_04_console.js`

| Função | Para que serve |
|---|---|
| `ocultar` | Esconde chaves e senhas no log. |
| `tipoObj` / `ehErro` / `semQuery` / `nomeArq` | Tipo do valor, teste de erro, URL sem parâmetros, nome do arquivo. |
| `descErro` / `descNo` / `fmt` / `montar` | Transforma erro, elemento e valores em texto. |
| `add` | Registra uma linha. |
| `console.*` e `fetch` substituídos | Espelham mensagens e falhas de rede. |
| `diagnostico` | Informações do aparelho. |
| `carregarHist` / `salvarHist` / `navHist` | Histórico de comandos. |
| `avaliar` / `executar` | Executa JS digitado (ver B1). |
| `caminhoEl` / `inspecionar` (`handler`) | Mostra dados do elemento tocado. |
| `enviarAoChat` | Manda o log ao agente. |
| `lerFlutuante` / `gravarFlutuante` / `definirFlutuante` / `rotuloFlut` | Modo flutuante. |
| `el` / `btn` / `banner` / `hora` | Cria elemento, botão, aviso e horário. |
| `passa` / `linha` / `atualizarSelo` | Filtra, desenha linha, conta erros. |
| `criarVisao` / `acrescentarEm` / `distribuir` / `renderizar` | Mostra o log nas telas abertas. |
| `textoDe` / `textoVisivel` / `copiarParaClipboard` / `copiar` | Extrai e copia o log. |
| `limpar` | Apaga o log. |
| `aplicarBotao` / `abrir` / `fechar` | Botão 🐞 e painel. |
| `rotuloRede` / `atualizarToggles` / `atualizarRedeBotoes` | Rótulos dos botões. |
| `montarBarra` / `montarInterativo` / `montarUI` / `desenharTela` | Monta as partes da tela. |
| `registrar` / `iniciar` | Registra o módulo e inicia. |
| `ErpConsole` 🌐 | Atalhos do console para outros scripts. |

### 5.6 `mod_05_loja.js`

| Função | Para que serve |
|---|---|
| `atualizarPrevia` | Mostra ou esconde a prévia. |
| `trocarImagem` / `removerImagem` | Troca e remove banner/logo. |
| `salvarDadosLoja` | Salva os dados da loja. |
| `ERP_MODULOS.cfg.desenhar` | Desenha a tela. |

### 5.7 `mod_06_produtos.js`

| Função | Para que serve |
|---|---|
| `hashPedido` 🌐 (`c`) | Código de conferência do pedido (cyrb53). |
| `lerCodigo` (`fim`, `erro`, `laco`, `go`) | Leitor de código para o catálogo gerado. |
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
| `dadosPublicos` | Separa o que pode ir ao catálogo. |
| `exportarHTMLCompleto` 🌐 | Gera o catálogo simples (o atalho global é trocado pelo `mod_11`). |
| `ERP_MODULOS.catalogo.desenhar` | Desenha a tela. |

### 5.8 `mod_07_pdv.js`

| Função | Para que serve |
|---|---|
| `hashLocal` (`c`) | Código de conferência, com cópia própria. |
| `turnoAberto` | Acha o turno sem fechamento. |
| `brNum` / `fmtTel` | Lê número brasileiro; formata telefone. |
| `clienteDoPedido` (`nm`) / `clientePdv` | Acha ou cria o cliente. |
| `resolverItem` | Confere produto, opções e preço. |
| `validarPedido` (`g`) | Valida a mensagem do WhatsApp. |
| `registrarPedido` | Envia o pedido para Entregas. |
| `pdvTotal` / `pdvAchar` / `pdvBuscar` | Total e busca. |
| `pdvAdd` / `pdvQtd` | Adiciona item e muda quantidade. |
| `pdvPeso` / `pdvPesoUI` | Calcula e mostra o peso. |
| `pdvRender` | Atualiza a venda. |
| `pdvFinalizar` | Registra a venda e baixa o estoque. |
| `registrarSangria` | Registra saída de dinheiro. |
| `ERP_MODULOS.pdv.desenhar` | Desenha a tela. |

### 5.9 `mod_08_entregas.js`

| Função | Para que serve |
|---|---|
| `statusDe` / `rotuloStatus` | Situação do pedido e seu texto. |
| `atualizarBadgeMenu` | Quantidade em aberto no menu. |
| `alterarPedido` | Muda, salva e redesenha. |
| `confirmarEntrega` / `confirmarRecebimento` / `cancelarPedido` | Etapas do pedido. |
| `entRender` | Lista com filtros. |
| `ERP_MODULOS.ent.desenhar` | Desenha a tela. |

### 5.10 `mod_09_financeiro.js`

| Função | Para que serve |
|---|---|
| `turnoAberto` | Acha o turno sem fechamento. |
| `somaForma` / `somaSaidas` / `somaTotal` | Somas por pagamento, sangria e total. |
| `rotuloStatus` / `xe` | Texto da situação; protege texto no XML. |
| `abrirTurno` / `fecharTurno` | Abre e fecha o turno. |
| `finDados` (`dentro`) | Filtra por período. |
| `finLinhas` (`L`, `lin`, `btn`, `mk`) | Monta as linhas da tela. |
| `imprimirHTML` / `imprimirCupom` 🌐 / `imprimirPeriodo` (`tab`) | Impressões. |
| `exportarXMLFiltrado` (`dig`) | XML para conferência. |
| `finRender` | Atualiza a tela. |
| `ERP_MODULOS.fin.desenhar` | Desenha a tela. |

### 5.11 `mod_10_clientes.js`

| Função | Para que serve |
|---|---|
| `fmtTel` / `rotuloStatus` | Formata telefone; texto da situação. |
| `resumoCliente` | Quantidade, total e última compra. |
| `clienteAbrir` / `clienteFechar` | Abre e fecha a ficha. |
| `clienteSalvar` / `clienteExcluir` | Salva e exclui. |
| `clienteWhats` | Abre o WhatsApp. |
| `clientesRender` | Lista com busca. |
| `ERP_MODULOS.clientes.desenhar` | Desenha a tela. |

### 5.12 `mod_11_gerador.js`

| Função | Para que serve |
|---|---|
| `criarConsoleMobile` (`montar`, `espelhar`) | Log na tela do catálogo (teste). |
| `hashPedido` (`c`) / `lerCodigo` (`fim`, `erro`, `laco`, `go`) | Cópias incluídas no catálogo. |
| `iniciarWidgetIA` (`hdr`, `sessao`, `bolha`, `enviar`) | Chat de IA do catálogo. |
| `lerFotoPosicao` / `lerFormOpcoes` | Lê posição da foto e opções. |
| `salvarPreferencias` | Salva a personalização. |
| `atualizarPreviaCard` | Prévia do cartão. |
| `dadosPublicos` | Separa o que pode ser público. |
| `gerarCatalogoPersonalizado` 🌐 (como `exportarHTMLCompleto`) | Gera e baixa o catálogo. |
| `ERP_MODULOS.gerador.desenhar` | Desenha a tela. |

**Funções dentro do catálogo gerado** (por `mod_06` e `mod_11`)

| Função | Para que serve |
|---|---|
| `$`, `R`, `h`, `prod`, `lab` | Elemento, moeda, criar elemento, produto, nome. |
| `toast` | Aviso rápido. |
| `cuPreco`, `cuNome`, `cuSpec` | Preço, nome e código do item personalizado. |
| `total`, `count`, `upd`, `lista` | Total, quantidade, botão e sacola. |
| `chips`, `grid` | Categorias e produtos. |
| `czSel`, `czUp`, `abrirCustom` | Tela de personalização. |

### 5.13 `mod_12_controlecaixa.js`

| Função | Para que serve |
|---|---|
| `garantirArray` | Garante a lista de lançamentos. |
| `hojeISO` / `somarMeses` / `fmtData` | Datas. |
| `gerarParcelas` | Cria as parcelas. |
| `statusVisual` / `validarForm` | Situação na tela; valida o formulário. |
| `formatoDeArquivo` / `tamanhoLegivel` | Tipo e tamanho do arquivo. |
| `caixaProcessarArquivo` | Comprime imagem ou lê PDF. |
| `salvarAnexo` / `trocarAnexo` / `carregarAnexo` | Guarda, troca e lê anexo. |
| `dataUrlParaBlob` | Converte o anexo para abrir. |
| `caixaRascAbrirDb` / `caixaRascColeta` / `caixaRascLer` / `caixaRascApagar` | Banco e leitura do rascunho. |
| `caixaRascSalvarAgora` / `caixaRascDescarregar` / `caixaRascAgendar` | Gravação automática do rascunho. |
| `caixaRascRestaurar` / `caixaDescartarRascunho` | Restaura ou descarta. |
| `caixaAtualizarStatusAnexo` | Nome do anexo pendente. |
| `caixaSalvarNovo` / `caixaDarBaixa` / `caixaExcluir` | Cria, paga e exclui. |
| `caixaAbrirScanner` / `caixaCopiarCodigo` | Lê e copia o código. |
| `caixaLimparForm` | Limpa o formulário. |
| `caixaFiltrados` / `linhaHtml` / `caixaRender` | Filtra e desenha a lista. |
| `caixaVerAnexo` | Abre o anexo. |
| `caixaRegistrarDeExtracao` | Grava o que a IA leu, após confirmação. |
| `ERP_MODULOS.caixa.desenhar` | Desenha a tela. |

### 5.14 `mod_13_dashboard.js`

| Função | Para que serve |
|---|---|
| `hojeISO` / `somarDias` / `estadoData` / `fmtData` | Datas e situação do vencimento. |
| `calcularVencendo` | Contas e produtos vencendo. |
| `produtosEstoqueBaixo` | Produtos no mínimo ou abaixo. |
| `resumoTexto` / `painelResumoVencimentos` 🌐 | Resumo que o agente lê. |
| `cardHtml` / `linhaLancHtml` / `linhaProdHtml` / `linhaEstoqueHtml` / `avisosCompactoHtml` | Partes da tela. |
| `ERP_MODULOS.dashboard.desenhar` | Desenha o painel. |

### 5.15 `sw.js`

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

## 7. Relatório de problemas encontrados

### 7.1 Resumo

**O sistema ainda não está pronto para clientes.** A base de segurança é boa, mas há perda de dados na restauração do backup e botões que não funcionam. Para uso próprio, corrija antes os itens **A1 a A4**.

| Alta | Média | Baixa | Total |
|---|---|---|---|
| 11 | 34 | 13 | 58 |

**Provas:** **[E]** trecho do código executado nesta auditoria · **[C]** visto no código · **[S]** consultado no Supabase.

### 7.2 Gravidade alta

| ID | Onde | Problema e efeito | Correção | Prova |
|---|---|---|---|---|
| A1 | `mod_02` `alterarSenhaLocal` | A troca de senha grava primeiro um registro **sem a chave dos dados** e avisa "sucesso" antes de regravá-la. Se o app fechar nesse instante, todos os dados ficam ilegíveis. Também aceita 6 caracteres; o login exige 8. | Usar `trocarSenhaSegura`, que já existe no `index.html`. | [E] |
| A2 | `mod_02` `mesclarBackupTexto` | A restauração **ignora os lançamentos** do Controle de Caixa. O backup os contém, mas contas e parcelas não voltam. | Incluir `lancamentos` na mesclagem, ficando com o `atualizadoEm` mais recente. | [E] |
| A3 | `mod_02` `mesclarContextos` | De vários anexos do caixa, só **o primeiro** é importado, com outro número, então o lançamento perde a ligação com ele. | Comparar pelo `uid` e atualizar o `anexoId`. | [E] |
| A4 | `mod_13` | O botão **"Fazer backup agora" do Painel não funciona**: chama `executarSeguro`, que só existe dentro do módulo de avisos. | Chamar `window.exportarBackup` com verificação. | [E] |
| A5 | `mod_03`, `mod_12` | Conversas do agente (com imagens e áudios) e rascunho do caixa ficam **sem criptografia** em bancos separados. "Apagar banco" e "Esqueci a senha" não os apagam: a conversa antiga reaparece para o próximo usuário. | Cifrar com a chave da sessão e apagar os três bancos juntos. | [C] |
| A6 | `mod_06`, `mod_11` | No catálogo, a **observação do cliente** ("sem cebola") e o **troco** são digitados mas não vão na mensagem. A mensagem também não lista os itens de forma legível. | Incluir itens, linhas `📝` e troco no texto enviado. | [C] |
| A7 | `mod_08`, `mod_09` | Entrega recebida em **dinheiro não entra no turno**. O caixa fecha com sobra falsa. | Gravar o turno no recebimento e somá-lo no fechamento. | [E] |
| A8 | `mod_02`, `mod_08`, `mod_09` | O financeiro importado de um backup não é validado e a quantidade do item vai para a tela sem proteção. Um arquivo adulterado **executa código** no painel, onde estão as chaves de IA. | Validar tudo ao importar e converter `qtd` em número. | [E] |
| A9 | `mod_03` | As chaves de IA ficam no aparelho e são usadas direto do navegador. | Em produção, mover para uma Edge Function com login. | [C] |
| A10 | `mod_02` (Edge Function v4) | O modo `testeReal` chama a IA **sem login e sem limite de uso**. Quem souber o endereço gasta a sua cota. | Exigir login ou segredo, ou remover. | [C] |

### 7.3 Gravidade média

| ID | Onde | Problema e efeito | Correção | Prova |
|---|---|---|---|---|
| M1 | `mod_06`, `mod_12`, `mod_13` | "Hoje" é calculado no horário de Londres. **Após as 21h em Belém** já conta como amanhã: conta vence antes e pagamento sai com data errada. | Usar a data local. | [E] |
| M2 | `mod_09` | O XML grava hora de Londres com fuso `-03:00`: venda das 22:30 sai como 01:30 do dia seguinte. | Converter para a hora local. | [E] |
| M3 | `mod_03` `iaChamarComFallback` | Se uma IA demora mais de 90 s, o sistema entende como **cancelamento do usuário** e não tenta a próxima. | Diferenciar tempo esgotado de cancelamento. | [E] |
| M4 | `mod_13` | O Painel **sempre mostra turno "Fechado"**: a função `turnoAberto` não é visível fora do PDV e do Financeiro. | Mover `turnoAberto` para o núcleo. | [E] |
| M5 | `mod_07`, `mod_09` | Após mesclar backup, um aparelho usa o **turno aberto de outro**. | Filtrar pelo aparelho (`dev`). | [E] |
| M6 | `mod_07` `pdvQtd` | O botão **+** vende acima do estoque; só a primeira inclusão confere. | Repetir a conferência. | [E] |
| M7 | `mod_07` `pdvAdd` | O PDV ignora opções e adicionais e vende item "sob orçamento" por R$ 0,00. | Abrir escolha de opções e pedir o preço. | [C] |
| M8 | `mod_07`, `mod_09` | Não há como cancelar ou estornar uma venda do PDV. | Criar cancelamento com devolução de estoque. | [C] |
| M9 | `mod_09` `fecharTurno` | Com o campo vazio, fecha o turno com **R$ 0,00 contado**, sem confirmar e sem desfazer. | Exigir valor e confirmação. | [C] |
| M10 | `mod_09` `finRender` | Digitar na busca apaga o fundo ou o valor contado já preenchido. | Atualizar só a lista. | [C] |
| M11 | `mod_12` `caixaDarBaixa` | Só marca como pago se um arquivo for escolhido. **Sem comprovante, não dá para dar baixa.** | Perguntar se deseja anexar. | [C] |
| M12 | `mod_03`, `mod_12` | Anexos do caixa aparecem nas Fontes como "Sem título" e podem ser apagados ou sobrescritos por ali. | Ignorar `tipoRegistro` `anexoCaixa`. | [C] |
| M13 | `mod_13` | "Saldo do mês" soma só o Controle de Caixa, sem PDV nem pedidos. | Somar tudo ou mudar o rótulo. | [C] |
| M14 | `mod_02`, `mod_11` | O passo "Baixar catálogo pronto com o chat" gera o arquivo **sem o chat**, se a opção de IA não estiver marcada no Gerador. | Forçar a IA nesse botão. | [C] |
| M15 | `mod_06` | "Gerar catálogo" em Produtos usa a versão antiga e ignora foto, IA e demais escolhas do Gerador. | Chamar `window.exportarHTMLCompleto`. | [C] |
| M16 | `mod_11` `iniciarWidgetIA` | O chat do catálogo ignora o encaminhamento de serviços ao WhatsApp e não envia nome e endereço do pedido da IA. | Usar a lógica do `chat.js` v4. | [C] |
| M17 | `mod_06`, `mod_11` | O cliente não consegue **remover item da sacola** nem mudar a quantidade depois. | Botões − e + na sacola. | [C] |
| M18 | `mod_06` `agruparVariacoes` | Ao agrupar tamanhos, o estoque e o código das outras variações se perdem. | Transferir o saldo e avisar. | [C] |
| M19 | `mod_06` `nfSalvar` | Importar a mesma NF-e duas vezes dobra o estoque. | Guardar a chave de acesso e recusar repetição. | [C] |
| M20 | `mod_02` | O backup "com chaves" expõe as chaves de IA, mas a restauração **nunca as lê**. O da nuvem as inclui sem perguntar. | Não exportar chaves. | [C] |
| M21 | `mod_03`, `mod_02` | Fontes são gravadas em texto puro e só cifradas no próximo bloqueio ou login. | Usar `ctxGravar`. | [C] |
| M22 | `index.html`, `mod_03` | O `index.html` chama `agenteAoBloquear`, que não existe. Ao bloquear, microfone e voz podem continuar, e conversa e chaves seguem na memória. | Criar a função e limpar tudo. | [C] |
| M23 | `index.html` | `style.css` é chamado, mas **não está no projeto**. | Enviar o arquivo ou remover a linha. | [C] |
| M24 | `index.html` (CSS) | Faltam classes usadas nos módulos (`bg-gray-700`, `bg-purple-700`, `bg-green-900`, `border-red-600`, `grid-cols-3`). Imprimir, 💬 e "Substituir todas" ficam com **texto branco sem fundo**. Pode mudar se o `style.css` ausente as tiver. | Acrescentar as classes. | [E] |
| M25 | `index.html` | Nunca pede armazenamento persistente; o navegador pode apagar os dados por falta de espaço. | Chamar `navigator.storage.persist()`. | [C] |
| M26 | `index.html` | Cada venda regrava todo o histórico num só registro, e isso fica mais lento com o tempo. | Um registro por venda. | [C] |
| M27 | Vários | Ids criados com data e hora podem coincidir entre aparelhos. | Usar UUID. | [C] |
| M28 | `mod_02` (SQL v4) | `catalogo_sincronizar` pode ser chamada sem login, só com o token, e a função de borda aceita qualquer site por padrão. | Exigir login e fixar o domínio. | [C] |
| M29 | `index.html` | A CSP libera `unsafe-inline`, o que permite o efeito de A8, e `localhost`. | Tirar scripts embutidos na versão do cliente. | [E] |
| M30 | Avisos, `mod_10` | Dizem que não há cópia em servidor, o que deixa de ser verdade com backup na nuvem ou banco online. Faltam telas de consentimento, exportação e anonimização. | Reescrever e criar as telas LGPD. | [C] |

### 7.4 Banco online

| ID | Grav. | Problema e efeito | Correção | Prova |
|---|---|---|---|---|
| D1 | Alta | O app **não usa** este banco. As 18 tabelas existem, com RLS e 0 linhas, e não há Edge Function publicada. O chat do catálogo também não funciona neste projeto. | Fazer login e sincronização. | [S] |
| D2 | Média | `lancamentos` não tem parcelas, código de barras nem anexo, e usa receita/despesa em vez de entrada/saída. `pedidos` não tem data de entrega, de pagamento nem baixa de estoque. | Ajustar antes de sincronizar. | [C] |
| D3 | Média | O papel `caixa` não pode movimentar estoque; assim, não conseguiria confirmar uma entrega com baixa. | Criar função `confirmar_entrega`. | [C] |
| D4 | Média | `registrar_venda` confere a soma, mas **não compara com o preço cadastrado**. Um caixa pode vender por qualquer valor. | Comparar e registrar o desconto. | [C] |
| D5 | Média | O próprio agente informa o risco da proposta e pode declarar "baixo" para algo alto. | Definir o risco no banco. | [C] |
| D6 | Baixa | O verificador mostra 4 avisos sobre funções `SECURITY DEFINER`. Elas conferem permissão por dentro. | Nenhuma; manter registrado. | [S] |

### 7.5 Gravidade baixa

| ID | Onde | Problema | Correção | Prova |
|---|---|---|---|---|
| B1 | `mod_04` | Executar código, Storage, Banco e Info **não funcionam**: a CSP bloqueia. | Remover esses botões ou o módulo. | [E] |
| B2 | `index.html` | Painel e Caixa faltam em `TITULOS`: o menu não os destaca. Os nomes em `ARQUIVOS_MODULOS` são antigos. | Atualizar as listas. | [C] |
| B3 | `mod_01` | Arquivo sem uso, com cópia no `index.html`. | Manter só um. | [C] |
| B4 | Vários | Código repetido: `hashPedido` (4×), `rotuloStatus` (3×), `turnoAberto`, `fmtTel`, `lerCodigo`, `dadosPublicos`, `hojeISO`, `fmtData` (2×). | Mover para o núcleo. | [C] |
| B5 | `mod_03` | A CSP bloqueia endereço próprio em `custom_openai`. Não há botão para editar conexão, embora o código exista. | Liberar o domínio; criar o botão. | [C] |
| B6 | `mod_03` | Os modelos padrão, como `claude-3-5-sonnet-latest` e `grok-2-latest`, são de gerações antigas. Não testei se ainda respondem. | Conferir em cada provedor. | [C] |
| B7 | `mod_03` | Com muitas Fontes no modo Completa, o corte em 42 mil caracteres pode eliminar a regra de leitura de boletos, que vem no fim. | Colocar a regra no início. | [C] |
| B8 | `mod_09` | Cupom de pedido pago ainda diz "Pagamento na entrega/conferir". | Mostrar a forma paga. | [C] |
| B9 | Vários | Backup, catálogo, XML e SQL não seguem o padrão `nome_v+data+hora.tipo`. | Usar uma única função de nome. | [C] |
| B10 | `index.html` | As instruções internas para a IA vão junto na página pública. | Mover para arquivo separado. | [C] |
| B11 | `mod_02` | O link do Mercado Pago é salvo sem conferir HTTPS (no Gerador é conferido). | Usar `ehHttps`. | [C] |
| B12 | `mod_02` | Backup na nuvem usa 200 mil iterações; o login usa 600 mil. | Subir para 600 mil em novo formato. | [C] |

### 7.6 O que está bom

- Banco local com AES-256-GCM e chave aleatória protegida pela senha.
- Bloqueio por inatividade, espera após erro, biometria e proteção contra aba dupla.
- Uso consistente de `esc()` nas telas; a exceção relevante é A8.
- Recusa de chave secreta do Supabase no app.
- Preço dos pedidos do WhatsApp recalculado pelo cadastro.
- RLS em todas as tabelas do banco online; vendas e auditoria protegidas contra alteração.
- Biblioteca externa ZXing com verificação de integridade (SRI).

### 7.7 Correções à auditoria de 19/12/2026

- **S4** dizia que o console executa qualquer código. No `index.html` atual, a CSP impede (B1).
- **S5** dizia não ter visto SRI. Ele existe nos dois pontos que carregam o ZXing.
- **S13** listava seis módulos não lidos. Todos foram lidos agora.

### 7.8 Ordem recomendada

1. **Não perder dados:** A1, A2, A3, M11, M12.
2. **Vender e fechar o caixa certo:** A4, A6, A7, M1, M4 a M10.
3. **Proteger:** A5, A8, M20 a M22.
4. **Catálogo e IA:** M3, M14 a M17, M23, M24.
5. **Antes de vender o sistema:** D1 a D5, A9, A10, M28 a M30 e retirada do `mod_04`.

### 7.9 Como foi verificado

- **Lidos por completo:** os 18 arquivos de texto. Nos 3 ícones, conferi que as dimensões batem com o manifesto.
- **Executado [E]:** trechos dos módulos reproduzidos em testes isolados, no Node (fuso de Belém) e no Google Chrome. Em A7, o teste reproduziu só o cálculo do fechamento.
- **Consultado [S]:** migrações, tabelas, avisos de segurança e funções de borda, sem alterar nada.
- **Não verificado:** o app inteiro rodando, com cliques reais; instalação como aplicativo; câmera, microfone e biometria; respostas dos provedores de IA; impressão; e as regras do banco com usuários reais.
- **Índice de funções:** feito por leitura, não por ferramenta automática.

Nenhum arquivo do sistema foi alterado nesta auditoria.

## 8. Checklist de tarefas

Atualizado em 23/12/2026. Os códigos (A1, M1, D1, B1…) são os da seção 7. Para marcar uma tarefa como feita, troque `[ ]` por `[x]`.

> ⚠️ Enquanto a Etapa 2 não terminar, use só dados de teste.

### Feito

- [x] Conta do GitHub renomeada e site no ar: <https://aristidesbpcaixa.github.io/>
- [x] Módulos `mod_05` a `mod_13`, `sw.js` e `manifest.webmanifest` enviados
- [x] Nome novo no README

### Etapa 1: acabamento do site

- [ ] Criar e enviar os 3 ícones novos
- [ ] Trocar "ERP_ABP" por "aristidesbp_caixa" nas telas e no app instalado, sem mudar o nome interno do banco, para não perder dados
- [ ] Remover o Console e a chamada ao `style.css`, que não existe (M23, B1)
- [ ] Incluir `mod_12` e `mod_13` na lista offline do `sw.js`
- [ ] Tirar o relatório de falhas (seção 7) do README público

### Etapa 2: urgente, antes de usar dados reais

- [ ] Troca de senha que pode deixar os dados ilegíveis (A1)
- [ ] Restauração que perde lançamentos e anexos (A2, A3)
- [ ] Botão "Fazer backup agora" do Painel, que dá erro (A4)
- [ ] Conversas do agente e rascunho do caixa sem criptografia (A5)
- [ ] Observação e troco que não chegam no pedido (A6)
- [ ] Entrega em dinheiro fora do caixa (A7)
- [ ] Backup adulterado que executa código (A8)

### Etapa 3: correções do dia a dia

- [ ] Data errada após as 21h (M1, M2)
- [ ] Caixa e PDV: turno, estoque, cancelamento e baixa (M4 a M13)
- [ ] Produtos e catálogo (M14 a M19)
- [ ] Agente, backup e segurança (M3, M20 a M22, M25 a M27, M29)
- [ ] Botões invisíveis (M24)
- [ ] Ajustes menores (B2 a B12)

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
