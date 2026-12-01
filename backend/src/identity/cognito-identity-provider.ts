import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import {
  AdminAddUserToGroupCommand,
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminSetUserPasswordCommand,
  CognitoIdentityProviderClient,
  type AttributeType,
} from '@aws-sdk/client-cognito-identity-provider';
import {
  EmailTakenError,
  InvalidPasswordError,
  UsernameTakenError,
  type IdentityProvider,
  type NewIdentity,
} from './identity-provider';

/**
 * Cognito admin API. In ECS the credentials come from the backend task role
 * (infra/modules/containers: AdminCreateUser, AdminAddUserToGroup, ...).
 */
@Injectable()
export class CognitoIdentityProvider implements IdentityProvider {
  private readonly logger = new Logger(CognitoIdentityProvider.name);
  private readonly userPoolId = process.env.COGNITO_USER_POOL_ID ?? '';
  private readonly client = new CognitoIdentityProviderClient({
    region: process.env.AWS_REGION || this.userPoolId.split('_')[0] || 'sa-east-1',
  });

  private poolId(): string {
    if (!this.userPoolId) throw new ServiceUnavailableException('Account management unavailable');
    return this.userPoolId;
  }

  async createUser(input: NewIdentity): Promise<{ sub: string }> {
    const UserPoolId = this.poolId();
    const attributes: AttributeType[] = [{ Name: 'name', Value: input.name }];
    if (input.email) attributes.push({ Name: 'email', Value: input.email }, { Name: 'email_verified', Value: 'true' });

    let sub: string | undefined;
    try {
      const result = await this.client.send(
        new AdminCreateUserCommand({
          UserPoolId,
          Username: input.username,
          UserAttributes: attributes,
          // With a permanent password, the temporary one is a throwaway replaced right below.
          TemporaryPassword: input.permanentPassword ? undefined : input.temporaryPassword,
          // Students have no email: the teacher or guardian hands the password over.
          ...(input.email ? { DesiredDeliveryMediums: ['EMAIL'] } : { MessageAction: 'SUPPRESS' }),
        }),
      );
      sub = result.User?.Attributes?.find((a) => a.Name === 'sub')?.Value;
    } catch (error) {
      const name = (error as { name?: string }).name;
      if (name === 'UsernameExistsException') throw new UsernameTakenError(input.username);
      if (name === 'AliasExistsException') throw new EmailTakenError(input.email);
      if (name === 'InvalidPasswordException') throw new InvalidPasswordError(input.username);
      throw error;
    }
    if (!sub) throw new Error('Cognito did not return the new user sub');

    try {
      await this.client.send(new AdminAddUserToGroupCommand({ UserPoolId, Username: input.username, GroupName: input.group }));
      if (input.permanentPassword) await this.setPermanentPassword(input.username, input.permanentPassword);
    } catch (error) {
      await this.deleteUser(input.username).catch(() => undefined);
      throw error;
    }
    this.logger.log(`Account created: ${input.username} (${input.group})`);
    return { sub };
  }

  async setTemporaryPassword(username: string, password: string): Promise<void> {
    await this.client.send(
      new AdminSetUserPasswordCommand({ UserPoolId: this.poolId(), Username: username, Password: password, Permanent: false }),
    );
  }

  async setPermanentPassword(username: string, password: string): Promise<void> {
    try {
      await this.client.send(
        new AdminSetUserPasswordCommand({ UserPoolId: this.poolId(), Username: username, Password: password, Permanent: true }),
      );
    } catch (error) {
      if ((error as { name?: string }).name === 'InvalidPasswordException') throw new InvalidPasswordError(username);
      throw error;
    }
  }

  async deleteUser(username: string): Promise<void> {
    await this.client.send(new AdminDeleteUserCommand({ UserPoolId: this.poolId(), Username: username }));
    this.logger.warn(`Account deleted: ${username}`);
  }
}
