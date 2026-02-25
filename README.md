🎙️ Grave Fácil - Estúdio Multipista Acessível
O Grave Fácil é uma DAW (Digital Audio Workstation) experimental desenvolvida exclusivamente para navegadores, com foco em processamento de áudio em tempo real e acessibilidade extrema. O projeto nasceu da necessidade de oferecer a músicos cegos ou com baixa visão uma ferramenta autônoma para gravação de sobreposição (overdub) diretamente pelo celular ou computador.

🌟 Diferenciais do Projeto
1. Acessibilidade como Core
Diferente de softwares convencionais que possuem interfaces visuais densas, o Grave Fácil utiliza:

Sonificação (Earcons): Sinais sonoros distintos para início e fim de gravação e alertas de sistema.

Interface de Alto Contraste: Paleta de cores baseada em preto, branco e amarelo (WCAG AAA) com áreas de toque expandidas.

ARIA Live Regions: Notificações em tempo real para leitores de tela (TalkBack/VoiceOver).

2. Motor de Áudio Profissional
Desenvolvido sobre a Web Audio API, o sistema garante:

Sincronia Amostra-a-Amostra: Gravações multipista que não saem do tempo.

Processamento Dinâmico: Compressor nativo para evitar distorção (clipping) e efeito de trêmolo no ganho automático.

Mixagem Offline: Renderização de alta velocidade para exportação final em MP3.

🚀 Funcionalidades Principais
Gravação em Camadas: Inicie com um metrônomo e adicione até 4 faixas de áudio em sincronia.

Importação de Backing Tracks: Carregue trilhas de apoio para guiar sua performance.

Mixagem Tátil: Ajuste de Volume e Pan (Panorama) individual por canal.

Metrônomo Integrado: Controle de BPM e volume com contagem regressiva (count-in) para preparação.

Exportação Flexível: Baixe pistas individuais ou a mixagem final processada.

🛠️ Tecnologias Utilizadas
Next.js 15+ (App Router & Turbopack)

TypeScript (Segurança de tipos em processamento binário)

Tailwind CSS (Design de alto contraste e responsividade)

Web Audio API (Roteamento de nós de áudio e DSP)

Lamejs (Encoding de MP3 no lado do cliente)

📦 Como Rodar o Projeto
Clone o repositório:

Bash
git clone https://github.com/seu-usuario/grave-facil.git
Instale as dependências:

Bash
npm install
Inicie o servidor de desenvolvimento:

Bash
npm run dev
Acesse em ambiente seguro (HTTPS):
O navegador exige HTTPS para liberar o acesso ao microfone e interfaces de áudio.

🛣️ Roadmap de Desenvolvimento
[ ] Integração com NAM (Neural Amp Modeler) via WebAssembly.

[ ] Persistência em IndexedDB para evitar perda de dados em quedas de energia/conexão.

[ ] Comandos de voz nativos via Web Speech API.

[ ] Visualizador de forma de onda (Waveform) de alto contraste.

📄 Licença
Este projeto está sob a licença MIT. Sinta-se à vontade para contribuir e expandir as fronteiras da acessibilidade musical.

Desenvolvido com foco na autonomia do músico. 🎧