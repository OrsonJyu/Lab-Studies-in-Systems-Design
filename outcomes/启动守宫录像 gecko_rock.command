#!/bin/zsh
# 双击运行：部署并启动 ROCK 上的守宫录像（project-camera/deploy/gecko_rock.py）
REPO="$HOME/orca/Lab-Studies-in-Systems-Design"
SCRIPT="$REPO/project-camera/deploy/gecko_rock.py"
cd "$REPO" || { echo "找不到仓库：$REPO"; read -k1 "?按任意键关闭"; exit 1; }
if [ ! -f "$SCRIPT" ]; then
    echo "当前分支（$(git branch --show-current)）里没有 gecko_rock.py。"
    echo "切到 code/console-v2，或等 PR #14–#17 合并到 main 后再运行。"
    read -k1 "?按任意键关闭"; exit 1
fi
python3 "$SCRIPT" "$@"
echo
read -k1 "?按任意键关闭"
