import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import type { CookieOptions, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { AuthService, SafeUser } from './auth.service';
import { LoginDto } from './auth.dto';
import { LocalAuthGuard } from '../common/guards/local-auth.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: ConfigService,
  ) {}

  private cookieBaseOptions(): Pick<
    CookieOptions,
    'secure' | 'sameSite' | 'domain'
  > {
    const secure =
      this.config.get<string>('COOKIE_SECURE', 'false') === 'true' ||
      this.config.get<string>('NODE_ENV', 'development') === 'production';
    const sameSite = this.config.get<'lax' | 'strict' | 'none'>(
      'COOKIE_SAME_SITE',
      'lax',
    );
    const domain = this.config.get<string>('COOKIE_DOMAIN') || undefined;
    return { secure, sameSite, domain };
  }

  private setCsrfCookie(response: Response, rememberMe = false): string {
    const csrfToken = randomUUID();
    const options: CookieOptions = {
      ...this.cookieBaseOptions(),
      httpOnly: false,
      path: '/',
    };
    if (rememberMe) {
      options.maxAge =
        Number(this.config.get<number>('JWT_REFRESH_TTL_DAYS', 7)) *
        24 *
        60 *
        60 *
        1000;
    }
    response.cookie('csrf_token', csrfToken, options);
    return csrfToken;
  }

  private setSessionCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    rememberMe: boolean,
  ): string {
    const base = this.cookieBaseOptions();
    const accessOptions: CookieOptions = {
      ...base,
      httpOnly: true,
      path: '/',
    };
    const refreshOptions: CookieOptions = {
      ...base,
      httpOnly: true,
      path: '/api/v1/auth',
    };

    if (rememberMe) {
      accessOptions.maxAge = 15 * 60 * 1000;
      refreshOptions.maxAge =
        Number(this.config.get<number>('JWT_REFRESH_TTL_DAYS', 7)) *
        24 *
        60 *
        60 *
        1000;
    }

    response.cookie('access_token', accessToken, accessOptions);
    response.cookie('refresh_token', refreshToken, refreshOptions);
    return this.setCsrfCookie(response, rememberMe);
  }

  @Post('login')
  @UseGuards(LocalAuthGuard)
  async login(
    @Body() body: LoginDto,
    @Req() request: Request & { user: SafeUser },
    @Res({ passthrough: true }) response: Response,
  ) {
    const session = await this.authService.issueSession(
      request.user,
      body.rememberMe === true,
    );
    const csrfToken = this.setSessionCookies(
      response,
      session.accessToken,
      session.refreshToken,
      session.rememberMe,
    );
    return { user: session.user, csrfToken };
  }

  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawToken = request.cookies?.refresh_token as string | undefined;
    if (!rawToken) throw new UnauthorizedException('Refresh cookie is missing.');
    const session = await this.authService.refresh(rawToken);
    const csrfToken = this.setSessionCookies(
      response,
      session.accessToken,
      session.refreshToken,
      session.rememberMe,
    );
    return { user: session.user, csrfToken };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(
      request.cookies?.refresh_token as string | undefined,
    );
    const base = this.cookieBaseOptions();
    response.clearCookie('access_token', { ...base, path: '/' });
    response.clearCookie('refresh_token', {
      ...base,
      path: '/api/v1/auth',
    });
    response.clearCookie('csrf_token', { ...base, path: '/' });
    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(
    @CurrentUser() user: SafeUser,
    @Res({ passthrough: true }) response: Response,
  ) {
    const csrfToken = this.setCsrfCookie(response, false);
    return { user, csrfToken };
  }
}
