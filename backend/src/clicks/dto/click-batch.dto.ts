import {
  IsArray,
  IsDateString,
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
  ArrayMinSize,
  ArrayMaxSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ClickBatchItemDto {
  @IsString()
  @MinLength(8)
  @MaxLength(80)
  localBatchId!: string;

  @IsInt()
  @Min(1)
  @Max(10_000)
  clickCount!: number;

  @IsDateString()
  firstClickAt!: string;

  @IsDateString()
  lastClickAt!: string;
}

export class ClickBatchUploadDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => ClickBatchItemDto)
  batches!: ClickBatchItemDto[];
}
