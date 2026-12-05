resource "azurerm_resource_group" "educloud" {
  name     = "EduCloud-RG"
  location = var.location
}

resource "azurerm_virtual_network" "educloud" {
  name                = "educloud-vnet"
  address_space       = ["10.20.0.0/16"]
  location            = azurerm_resource_group.educloud.location
  resource_group_name = azurerm_resource_group.educloud.name
}

resource "azurerm_subnet" "educloud" {
  name                            = "educloud-subnet"
  resource_group_name             = azurerm_resource_group.educloud.name
  virtual_network_name            = azurerm_virtual_network.educloud.name
  address_prefixes                = ["10.20.1.0/24"]
  default_outbound_access_enabled = false
}

resource "azurerm_public_ip" "educloud" {
  name                = "educloud-public-ip"
  location            = azurerm_resource_group.educloud.location
  resource_group_name = azurerm_resource_group.educloud.name
  allocation_method   = "Static"
  sku                 = "Standard"
}

resource "azurerm_network_security_group" "educloud" {
  name                = "educloud-nsg"
  location            = azurerm_resource_group.educloud.location
  resource_group_name = azurerm_resource_group.educloud.name

  security_rule {
    name                       = "SSH-Trusted-IPs"
    priority                   = 100
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefixes    = var.ssh_source_cidrs
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "HTTP"
    priority                   = 110
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "Internet"
    destination_address_prefix = "*"
  }

  # Azure's default DenyAllInBound blocks other Internet traffic, including
  # backend port 5001, PostgreSQL port 5432, and the local Compose port 8080.
}

resource "azurerm_network_interface" "educloud" {
  name                = "educloud-nic"
  location            = azurerm_resource_group.educloud.location
  resource_group_name = azurerm_resource_group.educloud.name

  ip_configuration {
    name                          = "primary"
    subnet_id                     = azurerm_subnet.educloud.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.educloud.id
  }
}

resource "azurerm_network_interface_security_group_association" "educloud" {
  network_interface_id      = azurerm_network_interface.educloud.id
  network_security_group_id = azurerm_network_security_group.educloud.id
}

resource "azurerm_linux_virtual_machine" "educloud" {
  name                            = "educloud-vm"
  computer_name                   = "educloud-vm"
  location                        = azurerm_resource_group.educloud.location
  resource_group_name             = azurerm_resource_group.educloud.name
  size                            = "Standard_B2als_v2"
  admin_username                  = var.admin_username
  disable_password_authentication = true
  network_interface_ids           = [azurerm_network_interface.educloud.id]

  admin_ssh_key {
    username   = var.admin_username
    public_key = trimspace(file(pathexpand(var.ssh_public_key_path)))
  }

  os_disk {
    name                 = "educloud-os-disk"
    caching              = "ReadWrite"
    storage_account_type = "Standard_LRS"
    disk_size_gb         = 30
  }

  # Canonical's server SKU is x86-64; server-arm64 is intentionally not used.
  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = var.ubuntu_image_version
  }

  custom_data = base64encode(templatefile("${path.module}/cloud-init.yaml", {
    admin_username = var.admin_username
  }))

  # Attach the firewall before bootstrapping the VM.
  depends_on = [azurerm_network_interface_security_group_association.educloud]
}
