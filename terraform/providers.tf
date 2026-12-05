terraform {
  required_version = ">= 1.6.0, < 2.0.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.0"
    }
  }
}

# Authenticate with Azure CLI and supply ARM_SUBSCRIPTION_ID in the environment.
provider "azurerm" {
  features {}

  # Required providers were registered separately; avoid subscription-wide writes.
  resource_provider_registrations = "none"
}
