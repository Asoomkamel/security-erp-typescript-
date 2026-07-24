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
  constructor(private readonly authService: AuthService) {}

  private setCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    rememberMe: boolean,
  ) {
    const secure = process.env.COOKIE_SECURE === 'true';
    const accessOptions: CookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/',
    };
    const refreshOptions: CookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'lax',
      path: '/api/v1/auth',
    };
    const csrfOptions: CookieOptions = {
      httpOnly: false,
      secure,
      sameSite: 'strict',
      path: '/',
    };

    if (rememberMe) {
      accessOptions.maxAge = 15 * 60 * 1000;
      const refreshMaxAge =
        Number(process.env.JWT_REFRESH_TTL_DAYS ?? 7) * 24 * 60 * 60 * 1000;
      refreshOptions.maxAge = refreshMaxAge;
      csrfOptions.maxAge = refreshMaxAge;
    }

    response.cookie('access_token', accessToken, accessOptions);
    response.cookie('refresh_token', refreshToken, refreshOptions);
    response.cookie('csrf_token', randomUUID(), csrfOptions);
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
    this.setCookies(
      response,
      session.accessToken,
      session.refreshToken,
      session.rememberMe,
    );
    return { user: session.user };
  }

  @Post('refresh')
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawToken = request.cookies?.refresh_token as string | undefined;
    if (!rawToken) throw new UnauthorizedException('Refresh cookie is missing.');
    const session = await this.authService.refresh(rawToken);
    this.setCookies(
      response,
      session.accessToken,
      session.refreshToken,
      session.rememberMe,
    );
    return { user: session.user };
  }

  @Post('logout')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await this.authService.logout(
      request.cookies?.refresh_token as string | undefined,
    );
    response.clearCookie('access_token', { path: '/' });
    response.clearCookie('refresh_token', { path: '/api/v1/auth' });
    response.clearCookie('csrf_token', { path: '/' });
    return { success: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: SafeUser) {
    return { user };
  }
}
