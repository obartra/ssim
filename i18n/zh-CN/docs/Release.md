<!-- i18n source=2904321ba85d -->

# 发布 SSIM.js

CI 是只读的，不能发布。发布通过 `.github/workflows/release.yml` 进行，它只在从默认分支手动触发时运行。它会检查请求的版本号与已提交的版本号一致，拒绝把预发布版本发到 `latest`，运行 [验证](Validation.md) 中的每一道关卡，然后通过 npm 可信发布带出处证明发布。不存在长期有效的 npm 令牌。

## 触发之前

1. 提交 `package.json` 中的版本号及对应的更新日志条目。
2. 在本地运行预检。它不发出网络请求，也不发布任何内容：

   ```sh
   RELEASE_VERSION=<version> RELEASE_TAG=latest npm run release:check
   npm pack --dry-run
   ```

3. 检查打包的文件列表、source map、类型声明和第三方声明。
4. 输入有变化的报告都要重新生成：`npm run bundle:size`、`npm run benchmark:algorithms`、`npm run benchmark:libraries`、`npm run benchmark:accuracy`。

## 发布之后

npm 页面显示的是已发布 tarball 中的 README，所以 README 的改动只有随发布才会到达 npm。README 中的图片从 `master` 分支加载，所以要先合并再发布。

## 一次性设置

- GitHub 的 `npm` 环境仅限 `master` 使用。工作流还会检查自己运行在默认分支上，并要求明确的版本号和分发标签。
- npm 可信发布已为所有者 `obartra`、仓库 `ssim`、工作流 `release.yml` 和环境 `npm` 配置好。它需要 npm 11.5.1 或更高版本，以及 Node 22.14 或更高版本；本地检查会核对 CLI 版本。参见 [npm 可信发布](https://docs.npmjs.com/trusted-publishers/)。
- `.github/release-environment.json` 中可选的审核人模板把 `obartra` 添加为审核人，并允许自审。设置必需审核人后，触发的发布会先等待批准，再运行检查和发布。
