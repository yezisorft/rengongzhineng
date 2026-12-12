#!/bin/zsh
set -eu
cd "${0:A:h}"
umask 077
mkdir -p data
url="http://127.0.0.1:17658"
ready() {
  /usr/bin/curl -fsS --noproxy '*' --max-time 2 "$url/api/product/page?pageSize=1" 2>/dev/null | /usr/bin/grep -q '"code":200' &&
  /usr/bin/curl -fsS --noproxy '*' --max-time 2 "$url/" 2>/dev/null | /usr/bin/grep -q '食安护航'
}
if ! ready; then
  if [[ ! -x runtime/java/bin/java || ! -f runtime/shian.jar || ! -f frontend/dist/index.html ]]; then
    echo '运行文件缺失，请保留整个项目文件夹。'
    exit 1
  fi
  echo '正在启动食安护航本机演示…'
  if [[ ! -s data/session.key ]]; then /usr/bin/openssl rand -hex 48 > data/session.key; fi
  export JWT_SECRET="$(<data/session.key)"
  if ! [[ -f data/server.pid && "$(ps -ww -p "$(cat data/server.pid)" -o command= 2>/dev/null)" == *"runtime/shian.jar --spring.profiles.active=demo"* ]]; then
    /usr/bin/nohup "$PWD/runtime/java/bin/java" -Xms64m -Xmx480m -Djava.awt.headless=true -Dfile.encoding=UTF-8 -jar "$PWD/runtime/shian.jar" --spring.profiles.active=demo < /dev/null > data/server.log 2>&1 &!
    echo $! > data/server.pid
  fi
  for check in {1..65}; do
    if /usr/bin/grep -q '后端启动成功' data/server.log 2>/dev/null && ready; then break; fi
    sleep 0.5
  done
fi
if ! ready; then
  echo '启动未完成。请检查端口 17658 是否被占用，或查看 data/server.log。'
  tail -12 data/server.log
  exit 1
fi
echo "食安护航已就绪  $url"
echo '可关闭此终端窗口。结束演示时，双击「停止食安护航.command」。'
if [[ "${1:-}" != "--no-open" ]]; then /usr/bin/open "$url"; fi
