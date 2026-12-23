import { IsEnum, IsOptional } from 'class-validator';
import { RequestStatus } from '../../common/enums/request-status.enum.js';

export class RequestQueryDto {
  @IsOptional()
  @IsEnum(RequestStatus)
  status?: RequestStatus;
}
