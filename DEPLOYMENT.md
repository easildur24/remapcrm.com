# RemapCRM Deployment Guide

This guide will help you deploy RemapCRM to AWS EKS with your custom domain `remapcrm.com`.

## Prerequisites

Before starting, ensure you have the following installed and configured:

- **AWS CLI** (v2.x) - [Installation Guide](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html)
- **kubectl** - [Installation Guide](https://kubernetes.io/docs/tasks/tools/)
- **Terraform** (v1.0+) - [Installation Guide](https://learn.hashicorp.com/tutorials/terraform/install-cli)
- **Docker** - [Installation Guide](https://docs.docker.com/get-docker/)
- **Node.js** (v18+) - [Installation Guide](https://nodejs.org/)
- **Go** (v1.21+) - [Installation Guide](https://golang.org/doc/install)

## AWS Setup

1. **Configure AWS CLI**:
   ```bash
   aws configure
   ```
   Enter your AWS Access Key ID, Secret Access Key, and set region to `us-east-1`.

2. **Verify Route53 Hosted Zone**:
   Since you already have a hosted zone for `remapcrm.com`, verify it's accessible:
   ```bash
   aws route53 list-hosted-zones --query "HostedZones[?Name=='remapcrm.com.']"
   ```
   The Terraform configuration will use your existing hosted zone (not create a new one).

## Deployment Steps

### Step 1: Clone and Setup

```bash
git clone <your-repo-url>
cd remapcrm.com
```

### Step 2: Infrastructure Setup

Run the infrastructure setup script:

```bash
./scripts/setup-infrastructure.sh
```

This script will:
- Create an S3 bucket for Terraform state
- Generate SSH keys for EKS nodes
- Deploy the EKS cluster and associated resources
- Create SSL certificates for your domain
- Set up VPC, subnets, and security groups

**Note**: This process takes 15-20 minutes and will create AWS resources that incur costs.

### Step 3: Application Deployment

After infrastructure is ready, deploy the application:

```bash
./scripts/deploy.sh
```

This script will:
- Build Docker images for frontend and backend
- Push images to Amazon ECR
- Deploy the application to EKS
- Configure ingress and load balancer

### Step 4: DNS Configuration

The DNS records will be created automatically! Here's how it works:

1. **ExternalDNS Integration**:
   The deployment includes ExternalDNS which will automatically create Route53 records in your existing hosted zone pointing to the Application Load Balancer.

2. **Monitor DNS Record Creation**:
   ```bash
   # Check if records are being created
   kubectl logs -f deployment/external-dns -n kube-system
   
   # Verify the ingress got an address
   kubectl get ingress remapcrm-ingress -n remapcrm
   ```

3. **Verify DNS Resolution** (may take a few minutes):
   ```bash
   nslookup remapcrm.com
   dig remapcrm.com
   ```

**Note**: ExternalDNS will automatically create A records for both `remapcrm.com` and `www.remapcrm.com` pointing to your load balancer. No manual DNS configuration needed!

## Verification

### Check Application Status

```bash
# Check all pods
kubectl get pods -n remapcrm

# Check services
kubectl get services -n remapcrm

# Check ingress
kubectl get ingress -n remapcrm

# View logs
kubectl logs -f deployment/backend -n remapcrm
kubectl logs -f deployment/frontend -n remapcrm
```

### Access the Application

1. **Via Load Balancer** (immediate):
   ```bash
   # Get the load balancer URL
   kubectl get ingress remapcrm-ingress -n remapcrm -o jsonpath='{.status.loadBalancer.ingress[0].hostname}'
   ```

2. **Via Domain** (after DNS propagation):
   - https://remapcrm.com
   - https://www.remapcrm.com

## Local Development

### Frontend Development

```bash
cd frontend
npm install
npm start
```

The frontend will be available at http://localhost:3000

### Backend Development

```bash
cd backend
go mod tidy
go run main.go
```

The backend API will be available at http://localhost:8080

### Full Stack with Docker

```bash
docker-compose up --build
```

This runs the complete stack locally:
- Frontend: http://localhost:3000
- Backend: http://localhost:8080
- Database: PostgreSQL on port 5432

## Environment Variables

### Backend Configuration

The following environment variables can be configured:

- `DATABASE_URL`: PostgreSQL connection string
- `ENVIRONMENT`: `development` or `production`
- `JWT_SECRET`: Secret key for JWT tokens
- `PORT`: Server port (default: 8080)

### Kubernetes Secrets

Secrets are managed in Kubernetes manifests:
- Database credentials in `k8s/postgres.yaml`
- Backend configuration in `k8s/backend.yaml`

## Monitoring and Maintenance

### View Application Logs

```bash
# Backend logs
kubectl logs -f deployment/backend -n remapcrm

# Frontend logs
kubectl logs -f deployment/frontend -n remapcrm

# Database logs
kubectl logs -f deployment/postgres -n remapcrm
```

### Scale Applications

```bash
# Scale backend
kubectl scale deployment backend --replicas=3 -n remapcrm

# Scale frontend
kubectl scale deployment frontend --replicas=3 -n remapcrm
```

### Update Application

1. **Build and push new images**:
   ```bash
   ./scripts/deploy.sh
   ```

2. **Or update specific components**:
   ```bash
   kubectl set image deployment/backend backend=your-registry/backend:new-tag -n remapcrm
   kubectl set image deployment/frontend frontend=your-registry/frontend:new-tag -n remapcrm
   ```

## Troubleshooting

### Common Issues

1. **Certificate not ready**:
   ```bash
   kubectl describe certificate -n remapcrm
   ```

2. **Ingress not getting IP**:
   ```bash
   kubectl describe ingress remapcrm-ingress -n remapcrm
   ```

3. **Pods not starting**:
   ```bash
   kubectl describe pod <pod-name> -n remapcrm
   ```

4. **Database connection issues**:
   ```bash
   kubectl exec -it deployment/postgres -n remapcrm -- psql -U user -d remapcrm
   ```

### Useful Commands

```bash
# Get all resources in namespace
kubectl get all -n remapcrm

# Port forward for local access
kubectl port-forward service/backend-service 8080:8080 -n remapcrm
kubectl port-forward service/frontend-service 3000:80 -n remapcrm

# Execute commands in pods
kubectl exec -it deployment/backend -n remapcrm -- /bin/sh
```

## Cleanup

To destroy all resources:

```bash
# Delete Kubernetes resources
kubectl delete namespace remapcrm

# Destroy infrastructure
cd infrastructure
terraform destroy
```

**Warning**: This will permanently delete all data and resources.

## Cost Optimization

- Use spot instances for non-production workloads
- Set up auto-scaling based on CPU/memory usage
- Monitor costs with AWS Cost Explorer
- Consider using AWS Fargate for serverless containers

## Security Considerations

- Regularly update container images
- Use AWS IAM roles for service accounts (IRSA)
- Enable network policies for pod-to-pod communication
- Regularly rotate secrets and certificates
- Monitor with AWS CloudTrail and GuardDuty

## Support

For issues and questions:
1. Check the logs using kubectl commands above
2. Review AWS CloudWatch logs
3. Check the GitHub Issues page
4. Contact the development team
