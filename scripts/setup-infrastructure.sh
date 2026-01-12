#!/bin/bash

set -e

# Configuration
AWS_REGION=${AWS_REGION:-us-east-1}
TERRAFORM_STATE_BUCKET="remapcrm-terraform-state"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    print_status "Checking prerequisites..."
    
    if ! command -v aws &> /dev/null; then
        print_error "AWS CLI is not installed"
        exit 1
    fi
    
    if ! command -v terraform &> /dev/null; then
        print_error "Terraform is not installed"
        exit 1
    fi
    
    if ! command -v ssh-keygen &> /dev/null; then
        print_error "ssh-keygen is not available"
        exit 1
    fi
    
    print_status "All prerequisites are met"
}

# Create S3 bucket for Terraform state
create_terraform_state_bucket() {
    print_status "Creating S3 bucket for Terraform state..."
    
    if aws s3 ls "s3://$TERRAFORM_STATE_BUCKET" 2>&1 | grep -q 'NoSuchBucket'; then
        aws s3 mb "s3://$TERRAFORM_STATE_BUCKET" --region $AWS_REGION
        
        # Enable versioning
        aws s3api put-bucket-versioning \
            --bucket $TERRAFORM_STATE_BUCKET \
            --versioning-configuration Status=Enabled
        
        # Enable server-side encryption
        aws s3api put-bucket-encryption \
            --bucket $TERRAFORM_STATE_BUCKET \
            --server-side-encryption-configuration '{
                "Rules": [
                    {
                        "ApplyServerSideEncryptionByDefault": {
                            "SSEAlgorithm": "AES256"
                        }
                    }
                ]
            }'
        
        print_status "Terraform state bucket created successfully"
    else
        print_status "Terraform state bucket already exists"
    fi
}

# Generate SSH key pair for EKS nodes
generate_ssh_key() {
    print_status "Generating SSH key pair for EKS nodes..."
    
    if [ ! -f "infrastructure/eks-nodes" ]; then
        ssh-keygen -t rsa -b 4096 -f infrastructure/eks-nodes -N "" -C "eks-nodes@remapcrm.com"
        print_status "SSH key pair generated"
    else
        print_status "SSH key pair already exists"
    fi
}

# Initialize and apply Terraform
setup_infrastructure() {
    print_status "Setting up infrastructure with Terraform..."
    
    cd infrastructure
    
    # Initialize Terraform
    terraform init
    
    # Plan the infrastructure
    terraform plan -out=tfplan
    
    # Ask for confirmation
    echo ""
    print_warning "This will create AWS resources that may incur costs."
    read -p "Do you want to proceed with creating the infrastructure? (y/N): " -n 1 -r
    echo ""
    
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        # Apply the plan
        terraform apply tfplan
        
        print_status "Infrastructure setup completed!"
        
        # Output important information
        echo ""
        print_status "Important outputs:"
        terraform output
        
    else
        print_status "Infrastructure setup cancelled"
        rm -f tfplan
    fi
    
    cd ..
}

# Update ingress with certificate ARN
update_ingress_config() {
    print_status "Updating ingress configuration..."
    
    cd infrastructure
    CERT_ARN=$(terraform output -raw certificate_arn 2>/dev/null || echo "")
    ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
    cd ..
    
    if [ ! -z "$CERT_ARN" ]; then
        sed -i.bak "s|arn:aws:acm:us-east-1:YOUR_ACCOUNT_ID:certificate/YOUR_CERTIFICATE_ID|$CERT_ARN|g" k8s/ingress.yaml
        rm -f k8s/ingress.yaml.bak
        print_status "Ingress configuration updated with certificate ARN"
    else
        print_warning "Could not retrieve certificate ARN. Please update k8s/ingress.yaml manually"
    fi
}

# Main setup function
main() {
    print_status "Starting infrastructure setup..."
    
    check_prerequisites
    create_terraform_state_bucket
    generate_ssh_key
    setup_infrastructure
    update_ingress_config
    
    print_status "Infrastructure setup completed!"
    echo ""
    print_status "Next steps:"
    echo "1. Wait for the certificate validation to complete (may take a few minutes)"
    echo "2. Run './scripts/deploy.sh' to deploy the application"
    echo "3. Update your Route53 records to point to the load balancer"
}

# Run main function
main "$@"
