import { IsEnum } from 'class-validator';

export enum ProviderAvailability {
  AVAILABLE = 'AVAILABLE',
  UNAVAILABLE = 'UNAVAILABLE',
}

export class UpdateAvailabilityDto {
  @IsEnum(ProviderAvailability)
  availability!: ProviderAvailability;
}
