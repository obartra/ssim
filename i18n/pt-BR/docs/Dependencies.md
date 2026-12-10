<!-- i18n source=550eca194319 -->

# Dependências

O pacote publicado não tem dependências em tempo de execução. Tudo nesta página serve para construir, testar ou medir a biblioteca. Nada disso vai no tarball do npm, e `npm run test:package` verifica isso.

## Ferramentas de desenvolvimento

O pacote raiz tem catorze dependências de desenvolvimento: TypeScript e typescript-eslint, ESLint, Prettier, esbuild, Playwright, Canvas, marked e highlight.js para o site, e dois builds de referência fixados do SSIM.js para verificações de regressão.

- O Canvas decodifica os casos de teste JPEG, GIF e BMP versionados no repositório. Manter um único decodificador mantém iguais os pixels por trás de cada pontuação registrada.
- O TypeScript fica na versão 6.0.3. O typescript-eslint 8.74.0 suporta TypeScript abaixo da 6.1.
- `@types/node` fica na linha do Node 22, para que as declarações sejam verificadas contra o runtime mínimo suportado. Os testes também rodam no Node 24 e 26.

O `npm audit` não relatou vulnerabilidades conhecidas no lockfile raiz em 2026-12-05.

## Bibliotecas de comparação

As outras bibliotecas são instaladas apenas em pacotes privados com os seus próprios lockfiles.

| Pasta                     | Contém                                                                                          | Usada por                                                |
| ------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `benchmarks/libraries`    | Outras bibliotecas SSIM, e o SSIM.js 3.5.0 e 4.0.1                                              | [Comparação de velocidade](Comparison.md) e o playground |
| `benchmarks/competitors`  | Bibliotecas SSIM e de diferença de pixels para os relatórios registrados de precisão e de tempo | [Fidelidade à referência](Reference-fidelity.md)         |
| `benchmarks/applications` | ODiff 4.5.0, Resemble.js 5.0.0 e looks-same 10.0.1                                              | [Estudo de aplicações](Applications.md)                  |

O `npm audit` não relatou vulnerabilidades conhecidas em `benchmarks/libraries` em 2026-12-05. As outras duas pastas registram as suas auditorias junto com os resultados: [competitors](benchmarks/dependency-audit.json), [applications](../benchmarks/applications/results/dependency-audit.json).

## Ambientes Python opcionais

Dois ambientes Python fixados dão suporte aos scripts de pesquisa. Nenhum deles é necessário para construir, testar ou usar a biblioteca.

- `generate/reference-requirements.txt`: NumPy, SciPy e xlrd, para exportar os arquivos de pontuação dos autores e analisar a concordância com avaliações humanas.
- `benchmarks/competitors/python-requirements.txt`: filtros científicos independentes usados como verificação cruzada.

Nenhuma toolchain de Rust, Go ou WebAssembly é necessária para construir ou usar o SSIM.js.
