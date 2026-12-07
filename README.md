# Folha de Estudo

Plataforma para enviar PDF ou Word, extrair as informações principais, revisar o conteúdo em prévia/editável, salvar online e baixar a folha em PDF ou DOCX.

## Como usar

Para usar o ChatGPT na geração da introdução, perguntas e conclusão, configure a variável `OPENAI_API_KEY`.

```bash
export OPENAI_API_KEY="sua-chave-da-openai"
```

Opcionalmente, escolha o modelo:

```bash
export OPENAI_MODEL="gpt-4o-mini"
```

Se a chave não estiver configurada, a plataforma continua funcionando com o gerador local.

1. Inicie a plataforma:

```bash
python3 server.py
```

2. Abra no navegador:

```text
http://127.0.0.1:8787
```

3. Clique em **Criar PDF** e selecione um arquivo PDF, DOCX, ODT ou RTF.
4. Revise a prévia ou edite os campos da folha.
5. Clique em **Salvar** para deixar a folha online ou em **Baixar** para escolher PDF/DOCX.

## Campos gerados

- Título da série
- Linha do culto
- Momento Generosidade
- Avisos / Agenda
- Momento da Visão
- Resumo
- Perguntas
- Conclusão

## Arquivos salvos

Os arquivos salvos ficam no Supabase (tabela `saved_files` e bucket `study-pdfs`) e aparecem para toda a equipe logada.
Se o Supabase estiver fora do ar, a plataforma mostra um erro ao salvar; o PDF continua podendo ser baixado.
Qualquer pessoa logada pode editar (salvando por cima do mesmo arquivo) e excluir arquivos; a lista mostra quem editou por último (políticas em `supabase-fix-permissoes.sql`).

## Formatos aceitos

PDF (com texto selecionável), DOCX, ODT e RTF funcionam no site e no computador.
Arquivos `.doc` (Word antigo) só são lidos no computador (macOS); no site, salve como DOCX ou PDF.

## Versículos para conferir

Depois de gerar a folha, a revisão mostra um aviso com os versículos que a IA escreveu e que não estavam no esboço enviado, para conferir na NAA antes de salvar.

## Vercel

No painel da Vercel, adicione `OPENAI_API_KEY` em **Project Settings > Environment Variables**.
Depois faça um novo deploy. O front continua o mesmo; apenas o backend passa a chamar a API da OpenAI.

A pasta `public/` é a que vale; `static/` é uma cópia mantida igual a ela.
