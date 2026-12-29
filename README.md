# EtiquetaJá

Sistema simples para criar e imprimir etiquetas de tintas.

Os dados ficam no banco SQL. No computador, o arquivo é `data/etiquetaja.db`. Na primeira execução, o catálogo de tintas é carregado de `data/tintas.json`.

## Como usar neste computador

1. Dê dois cliques em `start.bat`
2. Abra `http://localhost:3780`
3. Entre com a senha
4. Busque a tinta ou escolha **Avulsa**, edite o texto, confira a prévia e clique em **Imprimir**

## Como usar no Render

Abra o endereço `onrender.com` do serviço, entre com a senha, busque a tinta e imprima. A impressão continua saindo na impressora do computador que abriu a página.

No plano gratuito, a primeira abertura depois de um tempo parado pode levar cerca de um minuto. A tela avisa quando o servidor está acordando.

A etiqueta sai com o nome, o código de barras e um QR code com os telefones `+55 11 97997-4715` e `+55 11 98741-6900`. Na prévia, arraste o QR code com o mouse para escolher a posição na etiqueta.

Na janela de impressão, escolha a Zebra ZD220 ou a Elgin L42 e use tamanho real.

Tamanhos disponíveis, compatíveis com as duas impressoras de 4 polegadas: 40 × 25, 40 × 40, 50 × 30, 60 × 40, 80 × 50, 100 × 50 e 100 × 150 mm.

A direção da etiqueta pode ser horizontal ou vertical.

Também dá para fazer etiqueta avulsa: escolha **Avulsa**, digite o nome, o código e um texto extra, e edite o que precisar antes de imprimir.

Ao digitar, as letras ficam sempre maiúsculas.

O sistema lembra a última impressora, o tamanho, a direção e a quantidade. As últimas impressões ficam na aba **Últimas impressões** para reimprimir.

No catálogo, o leitor de código de barras preenche a tinta ao bipar o EAN ou o código.

Para atualizar o catálogo, envie a planilha do Omie em Excel, CSV ou JSON na tela, ou rode `python scripts/atualizar-catalogo.py` com a planilha nova.

A posição do QR e a margem ficam salvas no histórico. Ao tocar em uma impressão antiga, a etiqueta abre para conferência e só imprime quando você clicar em **Imprimir**.

Dá para montar uma fila com várias tintas e imprimir todas de uma vez, desde que tenham o mesmo tamanho.

Se faltar o nome ou o código de barras, o sistema avisa antes de imprimir.

No Render, o catálogo e o histórico ficam em um banco Postgres permanente.
