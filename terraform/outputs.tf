output "public_ip_address" {
  description = "Static public IPv4 address."
  value       = azurerm_public_ip.educloud.ip_address
}

output "ssh_connection_command" {
  description = "Run where the matching private key exists; assumes the same basename as the .pub file."
  value       = "ssh -i ${trimsuffix(var.ssh_public_key_path, ".pub")} ${var.admin_username}@${azurerm_public_ip.educloud.ip_address}"
}

output "application_url" {
  description = "HTTP endpoint after application deployment. The deployment must publish frontend 80:80; existing local Compose uses 8080:80."
  value       = "http://${azurerm_public_ip.educloud.ip_address}"
}

output "vm_name" {
  value = azurerm_linux_virtual_machine.educloud.name
}

output "resource_group_name" {
  value = azurerm_resource_group.educloud.name
}
