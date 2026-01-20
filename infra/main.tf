terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.region
}

data "archive_file" "remote_ec2_project" {
  type        = "zip"
  source_dir  = "${path.module}/../app/remote_ec2"
  output_path = "${path.module}/remote_ec2.zip"
}


resource "tls_private_key" "ssh_key" {
  algorithm = "RSA"
  rsa_bits  = 4096
}

resource "local_file" "ssh_private_key" {
  content         = tls_private_key.ssh_key.private_key_pem
  filename        = "${path.module}/ssh_keys/id_rsa_mqtt"
  file_permission = "0600"
}

resource "local_file" "app_env" {
  filename = "${path.module}/../app/local_client/.env"
  content  = <<EOF
MQTT_BROKER_IP=${aws_instance.mqtt_server.public_ip}
MQTT_PORT=1883
API_PORT=5000
EOF
}


# Creează EC2 key pair în AWS
resource "aws_key_pair" "terraform_key" {
  key_name   = "terraform-mqtt-key"
  public_key = tls_private_key.ssh_key.public_key_openssh
}

# Security Group pentru SSH + MQTT + API
resource "aws_security_group" "mqtt_sg" {
  name        = "mqtt-security-group"
  description = "Allow SSH, MQTT and API"

  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "MQTT"
    from_port   = 1883
    to_port     = 1883
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "API/WebSocket"
    from_port   = 5000
    to_port     = 5000
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    description = "All outbound"
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# Instanța EC2 Ubuntu
resource "aws_instance" "mqtt_server" {
  ami           = data.aws_ami.ubuntu.id
  instance_type = var.instance_type
  key_name      = aws_key_pair.terraform_key.key_name

  vpc_security_group_ids = [aws_security_group.mqtt_sg.id]

  user_data = templatefile("${path.module}/init.sh", {
    PROJECT_ZIP_BASE64 = filebase64(
      data.archive_file.remote_ec2_project.output_path
    )
  })

  tags = {
    Name = "mqtt-server"
  }
}


# AMI Ubuntu 22.04
data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}
