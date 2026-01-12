# RemapCRM - Real Estate CRM Platform

A modern real estate CRM platform built with React frontend and Go backend, deployed on AWS EKS.

## Architecture

- **Frontend**: React with TypeScript
- **Backend**: Go with Gin framework
- **Database**: PostgreSQL
- **Infrastructure**: AWS EKS, Route53, ALB
- **Deployment**: Docker containers with Kubernetes

## Project Structure

```
├── frontend/          # React TypeScript application
├── backend/           # Go API server
├── infrastructure/    # Terraform configurations
├── k8s/              # Kubernetes manifests
└── docker/           # Docker configurations
```

## Features

- Contact Management for Realtors
- Multiple Addresses per Contact
- Modern, Responsive UI
- RESTful API
- Cloud-native deployment

## Getting Started

### Prerequisites

- Node.js 18+
- Go 1.21+
- Docker
- kubectl
- Terraform
- AWS CLI

### Local Development

1. **Frontend**:
   ```bash
   cd frontend
   npm install
   npm start
   ```

2. **Backend**:
   ```bash
   cd backend
   go mod tidy
   go run main.go
   ```

### Deployment

The application is deployed on AWS EKS and accessible at https://remapcrm.com

## Environment Setup

Make sure to configure your AWS credentials and update the domain settings in the infrastructure configuration.
