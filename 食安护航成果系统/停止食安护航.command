#!/bin/zsh
set -eu
cd "${0:A:h}"
if [[ -s data/server.pid ]]; then
  pid="$(<data/server.pid)"
  if [[ "$pid" == <-> && "$(ps -ww -p "$pid" -o command= 2>/dev/null)" == *"$PWD/runtime/shian.jar --spring.profiles.active=demo"* ]]; then
    kill -TERM "$pid"
    for check in {1..30}; do
      if ! kill -0 "$pid" 2>/dev/null; then break; fi
      sleep 0.25
    done
    if kill -0 "$pid" 2>/dev/null; then echo '服务仍在退出，请稍候。'; exit 1; fi
    rm -f data/server.pid
    echo '已停止，演示数据已保留。'
    exit 0
  fi
fi
echo '此项目没有正在运行的服务。'
