import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as path from 'path';
import { Construct } from 'constructs';

export class CartServiceStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const cartLambda = new lambda.Function(this, 'CartServiceLambda', {
      runtime: lambda.Runtime.NODEJS_22_X,
      code: lambda.Code.fromAsset(path.join(__dirname, '..'), {
        bundling: {
          image: lambda.Runtime.NODEJS_22_X.bundlingImage,
          command: ['bash', '-c', 'echo docker'],
          local: {
            tryBundle(outputDir: string): boolean {
              const { execSync } = require('child_process');
              const rootDir = path.join(__dirname, '..');
              execSync(`npm --prefix "${rootDir}" run build`, { stdio: 'inherit' });
              execSync(`cp -r "${rootDir}/dist" "${outputDir}/"`, { stdio: 'inherit' });
              execSync(`cp "${rootDir}/package.json" "${outputDir}/package.json"`, { stdio: 'inherit' });
              execSync(`cp "${rootDir}/package-lock.json" "${outputDir}/package-lock.json"`, { stdio: 'inherit' });
              execSync(`npm install --omit=dev --prefix "${outputDir}"`, { stdio: 'inherit' });
              return true;
            },
          },
        },
      }),
      handler: 'dist/lambda.handler',
      timeout: cdk.Duration.seconds(30),
      memorySize: 512,
      environment: {
        DB_HOST: process.env.DB_HOST ?? '',
        DB_PORT: process.env.DB_PORT ?? '5432',
        DB_NAME: process.env.DB_NAME ?? 'cart_db',
        DB_USER: process.env.DB_USER ?? 'postgres',
        DB_PASSWORD: process.env.DB_PASSWORD ?? '',
      },
    });

    const api = new apigateway.LambdaRestApi(this, 'CartServiceApi', {
      handler: cartLambda,
      restApiName: 'Cart Service',
      proxy: true,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'Authorization',
          'X-Amz-Date',
          'X-Api-Key',
          'X-Amz-Security-Token',
        ],
      },
    });

    new cdk.CfnOutput(this, 'CartApiUrl', {
      value: api.url,
      description: 'Cart Service API URL',
      exportName: 'CartServiceApiUrl',
    });
  }
}
