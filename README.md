# ⚔️ 剑来·修仙录

基于烽火戏诸侯小说《剑来》设定的Web修仙小游戏，适配移动端界面。

## 🎮 游戏特色

- **境界系统**：完整十五境修行体系
  - 山上十境：炼气 → 筑基 → 洞府 → 观海 → 龙门 → 金丹 → 元婴 → 玉璞 → 仙人 → 飞升
  - 山巅五境：归真 → 剑仙 → 天人合一 → 合道 → 斩道
- **门派选择**：剑气长城、落魄山、真武山、龙虎山、神霄城、散修
- **修炼系统**：打坐修炼获取经验，积累经验突破境界
- **探索系统**：探索秘境，战斗妖兽，获取装备和灵石
- **装备系统**：普通/精良/稀有/传说/仙器品质装备
- **技能系统**：随境界解锁各种剑道技能

## 📁 项目结构

```
MP/
├── app.py              # Flask主应用
├── config.py           # 配置文件
├── models.py           # 数据库模型
├── game_logic.py       # 游戏逻辑
├── requirements.txt    # Python依赖
├── templates/          # HTML模板
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── create_character.html
│   └── game.html
└── static/             # 静态资源
    ├── css/
    │   ├── style.css
    │   └── game.css
    └── js/
        ├── common.js
        └── game.js
```

## 🚀 快速开始

### 1. 安装依赖

```bash
cd MP
pip install -r requirements.txt
```

### 2. 运行游戏（使用SQLite，默认）

```bash
python app.py
```

### 3. 访问游戏

打开浏览器访问：http://localhost:5000

手机访问：确保手机和电脑在同一网络，访问 http://电脑IP:5000

## 🗄️ 使用TiDB数据库（可选）

如果要使用TiDB作为数据库，设置以下环境变量：

```bash
# Windows PowerShell
$env:USE_TIDB = "true"
$env:TIDB_HOST = "your-tidb-host"
$env:TIDB_PORT = "4000"
$env:TIDB_USER = "root"
$env:TIDB_PASSWORD = "your-password"
$env:TIDB_DATABASE = "jianlai_game"

python app.py
```

或者使用 TiDB Cloud：

```bash
$env:USE_TIDB = "true"
$env:TIDB_HOST = "gateway01.xxx.prod.aws.tidbcloud.com"
$env:TIDB_PORT = "4000"
$env:TIDB_USER = "your-username"
$env:TIDB_PASSWORD = "your-password"
$env:TIDB_DATABASE = "jianlai_game"

python app.py
```

## 🎯 游戏玩法

1. **注册/登录**：创建账号进入游戏
2. **创建角色**：选择道号和门派
3. **修炼**：点击"修炼"积累经验值
4. **突破**：经验足够后点击"突破"提升境界
5. **探索**：探索秘境，战斗妖兽，获取装备
6. **休息**：恢复生命和灵力
7. **装备**：管理和装备获得的物品

## 📱 移动端适配

游戏界面已完全适配移动设备：
- 响应式布局
- 触摸友好的按钮
- 安全区域适配（iPhone X+）

## 🛠️ 技术栈

- **后端**：Flask + SQLAlchemy
- **数据库**：SQLite（默认）/ TiDB（可选）
- **前端**：HTML5 + CSS3 + JavaScript
- **样式**：响应式设计，古风修仙主题

---

## 📤 上传到 GitHub 教程

### 方法一：命令行上传（推荐）

#### 1. 安装 Git

如果还没有安装Git，从官网下载安装：https://git-scm.com/downloads

#### 2. 配置 Git（首次使用）

```powershell
git config --global user.name "你的GitHub用户名"
git config --global user.email "你的邮箱"
```

#### 3. 在 GitHub 创建仓库

1. 登录 GitHub：https://github.com
2. 点击右上角 `+` → `New repository`
3. 填写仓库名，例如：`jianlai-game`
4. 选择 Public 或 Private
5. **不要**勾选 "Add a README file"（因为我们已经有了）
6. 点击 `Create repository`

#### 4. 初始化本地仓库并上传

```powershell
# 进入项目目录
cd D:\python\psg\MP

# 创建 .gitignore 文件（忽略不需要上传的文件）
@"
__pycache__/
*.py[cod]
*.db
*.sqlite
.env
venv/
.idea/
.vscode/
"@ | Out-File -Encoding utf8 .gitignore

# 初始化 Git 仓库
git init

# 添加所有文件
git add .

# 提交代码
git commit -m "初始提交：剑来修仙录游戏"

# 添加远程仓库（替换为你的仓库地址）
git remote add origin https://github.com/你的用户名/jianlai-game.git

# 推送到 GitHub
git branch -M main
git push -u origin main
```

#### 5. 后续更新代码

```powershell
git add .
git commit -m "更新说明"
git push
```

### 方法二：使用 VS Code 上传

1. 在 VS Code 中打开项目文件夹
2. 点击左侧 **源代码管理** 图标（或按 `Ctrl+Shift+G`）
3. 点击 **初始化仓库**
4. 在消息框输入提交信息，点击 ✓ 提交
5. 点击 **发布到 GitHub**
6. 选择公开或私有仓库
7. 完成！

### 方法三：直接拖拽上传

1. 在 GitHub 创建新仓库
2. 打开仓库页面
3. 点击 `Add file` → `Upload files`
4. 拖拽项目文件夹中的所有文件
5. 点击 `Commit changes`

### 🔑 GitHub 认证问题

如果推送时提示输入密码，建议使用 Personal Access Token：

1. GitHub → Settings → Developer settings → Personal access tokens → Tokens (classic)
2. Generate new token，勾选 `repo` 权限
3. 复制生成的 token
4. 推送时用 token 代替密码

或者配置 SSH 密钥（一劳永逸）：

```powershell
# 生成 SSH 密钥
ssh-keygen -t ed25519 -C "你的邮箱"

# 查看公钥
cat ~/.ssh/id_ed25519.pub
```

将公钥添加到 GitHub → Settings → SSH and GPG keys → New SSH key

然后使用 SSH 地址：
```powershell
git remote set-url origin git@github.com:你的用户名/jianlai-game.git
```

---

## 📜 致谢

游戏设定灵感来源于烽火戏诸侯的网络小说《剑来》

## 📄 License

MIT License
