# Casa & Carro Alertas

Painel offline para acompanhar manutenções domésticas, revisões do carro, vencimentos de garantias e cuidados com pets. Todos os dados ficam salvos localmente no navegador, sem cadastro e sem envio para servidores externos.

## Como funcionam os alertas por data e quilometragem

Cada lembrete recebe uma cor de urgência automática:

- **Em dia (verde):** prazo acima de 30 dias e mais de 1.000 km de folga.
- **Próximo (amarelo):** vence em até 30 dias ou faltam até 1.000 km para a meta.
- **Vencido (vermelho):** data já passou ou o odômetro atingiu a quilometragem planejada.

Para itens da categoria **Carro**, você pode preencher apenas a data, apenas a quilometragem ou ambos. O painel compara a meta com o **Odômetro atual** informado no topo da página e prioriza o critério mais urgente.

Ao clicar em **Concluir**, o item é movido para o histórico de serviços realizados com data, custo e observação. Também há modelos rápidos para agilizar o cadastro e backup/restauração em JSON (com limite de 512 KB e validação de estrutura).

## Como importar os lembretes (.ics) no celular

Clique em **Exportar .ics** para baixar o arquivo `casa-carro-alertas.ics` no padrão iCalendar (RFC 5545).

- **Google Agenda (Android ou computador):** abra as configurações do Google Agenda, acesse **Importar e exportar** e selecione o arquivo `.ics`.
- **Calendário da Apple (iPhone/Mac):** envie ou abra o arquivo `.ics` no aparelho e toque em **Adicionar todos** para salvar os eventos.

## Verificação local

Execute os testes automatizados com Python 3:

```bash
python3 tests/verify.py
```

## Publicação na Vercel e GitHub Pages

O projeto não usa etapa de build. Para o **GitHub Pages**, ative a publicação pela branch principal.

Para a **Vercel**, importe o repositório diretamente. O arquivo `vercel.json` na raiz já define os headers de segurança (`Content-Security-Policy` restritiva, `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` e `Cross-Origin-Resource-Policy`).

## Licença

MIT — Copyright (c) 2026 Carlos.
