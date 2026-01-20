#!/bin/bash
set -e

apt update
apt install -y unzip docker.io docker-compose

systemctl enable docker
systemctl start docker

usermod -aG docker ubuntu

mkdir -p /home/ubuntu/project

cat <<'EOF' | base64 -d > /tmp/project.zip
${PROJECT_ZIP_BASE64}
EOF

unzip /tmp/project.zip -d /home/ubuntu/project
chown -R ubuntu:ubuntu /home/ubuntu/project

sudo -u ubuntu bash <<'EOS'
cd /home/ubuntu/project
docker-compose up -d
EOS
