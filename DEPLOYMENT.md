# 蚀石 · GitHub 与 Vercel 部署

## 第一次上传

使用 GitHub 账号 gtygjs-crypto 的私有仓库 [erosion-spinodoid](https://github.com/gtygjs-crypto/erosion-spinodoid)。根目录应直接显示 package.json、package-lock.json、index.html、启动网站.cmd、src、public 和 scripts。仓库已有源码时请直接克隆，避免在另一个目录初始化后强制推送。

```sh
git clone https://github.com/gtygjs-crypto/erosion-spinodoid.git
cd erosion-spinodoid
npm ci
npm test
npm run build
npm run preview
```

如需手动上传源码包，先解压 GITHUB.zip，复制内容到克隆目录，保留 .git。执行 git status，确认未加入依赖、模型测试文件或令牌。按下文更新流程提交。私有源码与公开的前端站点可同时存在，浏览器仍可获取构建后的脚本和公开资源。

## 从 GitHub 发布

1. 登录 [Vercel](https://vercel.com/new)，选择自己的个人空间。选择 Add New → Project，通过 GitHub 授予 Vercel 访问该私有仓库的权限。找不到仓库时检查 GitHub App 的仓库范围。
2. 选择 erosion-spinodoid 并 Import。框架选 Vite，Root Directory 保持仓库根目录。安装命令 npm ci，构建命令 npm run build，输出目录 dist，Node 24.x，环境变量留空。检查 Production Branch 为 main。
3. 点击 Deploy，查看 Build Logs。构建完成后在项目 Domains 复制生产域名。确认生产访问保护设置允许匿名访问，保留预览环境的访问限制。
4. 在未登录窗口和手机蜂窝网络打开生产链接。检查初始岩体、切换 GALLERY、进入布展、调整光照、刷新页面和控制台。确认 Worker 与 SVG 成功载入。只用验证后的生产域名制作黑白二维码，解码并用手机复核。
5. 若出现白屏，核对项目根目录、dist 输出、Node 版本与硬件加速。若模型缺失，核对 public 下的文件名大小写和资源路径。用户自行导入的 GLB 不会上传到服务器。

## 更新与回退

修改后重跑测试和构建。执行以下命令前检查暂存内容。

```sh
git status
git add -A
git diff --cached --stat
git commit -m "Refine exhibition controls"
git push origin main
```

核对 Vercel Deployments 构建对应的提交编号。若线上回归，先在 Deployments 找到此前验证过的生产版本，使用可用的回退或重新发布操作，再通过 git revert 回退有问题的提交并推送。不要用强制推送覆盖远程历史。原有 ChatGPT Sites 站点独立维护。
