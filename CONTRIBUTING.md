# Desenvolvimento

Crie cada branch a partir de `projeto-final` atualizado. Faça commits pequenos e completos, acompanhados dos testes pertinentes. Use `git diff --staged` antes do commit e não versione ambientes, credenciais ou artefatos gerados.

```bash
git switch projeto-final
git switch -c feat/nome-da-funcionalidade
# implementar, testar e revisar
git add caminho/dos/arquivos
git commit -m "feat(escopo): descreve a mudanca"
git switch projeto-final
git merge --no-ff feat/nome-da-funcionalidade
```

As branches auxiliares preservam a evolução de cada funcionalidade. O PR de avaliação será de `projeto-final` para `main` e deve permanecer aberto. Não faça merge desse PR durante a avaliação.

Mensagens e código devem descrever o comportamento real. Testes devem comprovar regras e falhas relevantes, sem depender da ordem de execução. Atualize a documentação quando alterar comandos, configuração ou funcionalidades. Explique na revisão o problema, a solução, a validação executada e suas limitações.
