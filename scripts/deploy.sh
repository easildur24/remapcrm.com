#!/bin/bash

set -e

# Configuration
AWS_REGION=${AWS_REGION:-us-east-1}
EKS_CLUSTER_NAME=${EKS_CLUSTER_NAME:-remapcrm-eks}
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
ECR_REGISTRY="${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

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
    
    if ! command -v kubectl &> /dev/null; then
        print_error "kubectl is not installed"
        exit 1
    fi
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed"
        exit 1
    fi
    
    print_status "All prerequisites are met"
}

# Login to ECR
ecr_login() {
    print_status "Logging into Amazon ECR..."
    aws ecr get-login-password --region $AWS_REGION | docker login --username AWS --password-stdin $ECR_REGISTRY
}

# Create ECR repositories if they don't exist
create_ecr_repos() {
    print_status "Creating ECR repositories..."
    
    aws ecr describe-repositories --repository-names remapcrm/frontend --region $AWS_REGION 2>/dev/null || \
        aws ecr create-repository --repository-name remapcrm/frontend --region $AWS_REGION
    
    aws ecr describe-repositories --repository-names remapcrm/backend --region $AWS_REGION 2>/dev/null || \
        aws ecr create-repository --repository-name remapcrm/backend --region $AWS_REGION
}

# Build and push images
build_and_push() {
    print_status "Building and pushing Docker images..."
    
    # Build frontend
    print_status "Building frontend image..."
    cd frontend
    docker build -t $ECR_REGISTRY/remapcrm/frontend:latest .
    docker push $ECR_REGISTRY/remapcrm/frontend:latest
    cd ..
    
    # Build backend
    print_status "Building backend image..."
    cd backend
    docker build -t $ECR_REGISTRY/remapcrm/backend:latest .
    docker push $ECR_REGISTRY/remapcrm/backend:latest
    cd ..
}

# Update kubeconfig
update_kubeconfig() {
    print_status "Updating kubeconfig..."
    aws eks update-kubeconfig --region $AWS_REGION --name $EKS_CLUSTER_NAME
}

# Deploy to Kubernetes
deploy_to_k8s() {
    print_status "Deploying to Kubernetes..."
    
    # Update image references in manifests
    sed -i.bak "s|remapcrm/frontend:latest|$ECR_REGISTRY/remapcrm/frontend:latest|g" k8s/frontend.yaml
    sed -i.bak "s|remapcrm/backend:latest|$ECR_REGISTRY/remapcrm/backend:latest|g" k8s/backend.yaml
    
    # Apply manifests
    kubectl apply -f k8s/namespace.yaml
    kubectl apply -f k8s/postgres.yaml
    kubectl apply -f k8s/backend.yaml
    kubectl apply -f k8s/frontend.yaml
    kubectl apply -f k8s/ingress.yaml
    
    # Wait for deployments
    print_status "Waiting for deployments to be ready..."
    kubectl rollout status deployment/postgres -n remapcrm --timeout=300s
    kubectl rollout status deployment/backend -n remapcrm --timeout=300s
    kubectl rollout status deployment/frontend -n remapcrm --timeout=300s
    
    # Restore original manifests
    mv k8s/frontend.yaml.bak k8s/frontend.yaml
    mv k8s/backend.yaml.bak k8s/backend.yaml
}

# Get application URL
get_app_url() {
    print_status "Getting application URL..."
    
    # Wait for ingress to get an address
    for i in {1..30}; do
        INGRESS_HOST=$(kubectl get ingress remapcrm-ingress -n remapcrm -o jsonpath='{.status.loadBalancer.ingress[0].hostname}' 2>/dev/null || echo "")
        if [ ! -z "$INGRESS_HOST" ]; then
            print_status "Application is available at: https://remapcrm.com"
            print_status "Load balancer hostname: $INGRESS_HOST"
            break
        fi
        print_warning "Waiting for ingress to get an address... (attempt $i/30)"
        sleep 10
    done
    
    if [ -z "$INGRESS_HOST" ]; then
        print_warning "Ingress address not available yet. Check later with: kubectl get ingress -n remapcrm"
    fi
}

# Main deployment function
main() {
    print_status "Starting deployment to EKS..."
    
    check_prerequisites
    ecr_login
    create_ecr_repos
    build_and_push
    update_kubeconfig
    deploy_to_k8s
    get_app_url
    
    print_status "Deployment completed successfully!"
}

# Run main function
main "$@"
