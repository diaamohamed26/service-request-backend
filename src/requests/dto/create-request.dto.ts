import { IsLatitude, IsLongitude } from 'class-validator';

export class CreateRequestDto {
  @IsLatitude()
  pickupLatitude!: number;

  @IsLongitude()
  pickupLongitude!: number;

  @IsLatitude()
  destinationLatitude!: number;

  @IsLongitude()
  destinationLongitude!: number;
}
