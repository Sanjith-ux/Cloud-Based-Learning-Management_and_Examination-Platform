variable "location" {
  description = "Azure region; changing this requires rechecking SKU, image and quota."
  type        = string
  default     = "eastasia"
}

variable "admin_username" {
  description = "Linux administrator used by both Azure and cloud-init."
  type        = string
  default     = "azureuser"

  validation {
    condition     = can(regex("^[a-z][a-z0-9_-]{0,31}$", var.admin_username)) && !contains(["root", "admin", "administrator", "user", "test", "guest"], var.admin_username)
    error_message = "Use a nonreserved Linux username starting with a lowercase letter, up to 32 characters."
  }
}

variable "ssh_public_key_path" {
  description = "Existing public key on the Terraform runner; never supply a private key. Supports ED25519 or RSA (at least 2048 bits)."
  type        = string
  default     = "~/.ssh/educloud_azure.pub"

  validation {
    condition     = endswith(var.ssh_public_key_path, ".pub")
    error_message = "Supply the path to a public key ending in .pub."
  }
}

variable "ssh_source_cidrs" {
  description = "Trusted public IPv4 CIDRs allowed to SSH, e.g. your university's public egress IP with /32. Required; no Internet-wide default."
  type        = list(string)
  nullable    = false

  validation {
    condition = length(var.ssh_source_cidrs) > 0 && alltrue([
      for cidr in var.ssh_source_cidrs :
      can(cidrnetmask(cidr)) && try(tonumber(split("/", cidr)[1]) > 0, false)
    ])
    error_message = "Provide at least one valid trusted IPv4 CIDR; 0.0.0.0/0 is prohibited. Use /32 for a single public IP."
  }
}

variable "ubuntu_image_version" {
  description = "Canonical Ubuntu 24.04 x86-64 image version. Pin the version verified by Azure CLI before planning for a repeatable deployment."
  type        = string
  default     = "24.04.202612030"
}
