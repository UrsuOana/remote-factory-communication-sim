output "ssh_command" {
  value = "ssh -i ${path.module}/ssh_keys/id_rsa_mqtt ubuntu@${aws_instance.mqtt_server.public_ip}"
}

output "vm_public_ip" {
  value = aws_instance.mqtt_server.public_ip
}
