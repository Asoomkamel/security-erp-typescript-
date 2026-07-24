import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SettingsService } from './settings.service';
import { UpdatePreferencesDto } from './settings.dto';

@ApiTags('User settings')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard)
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('preferences')
  get(@CurrentUser() user: AuthenticatedUser) {
    return this.settings.get(user.id);
  }

  @Patch('preferences')
  update(@CurrentUser() user: AuthenticatedUser, @Body() dto: UpdatePreferencesDto) {
    return this.settings.update(user.id, dto);
  }
}
