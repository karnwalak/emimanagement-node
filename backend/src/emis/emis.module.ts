import { Module } from '@nestjs/common';
import { EmisController } from './emis.controller';
import { EmisService } from './emis.service';
import { LoansModule } from '../loans/loans.module';

@Module({
  imports: [LoansModule],
  controllers: [EmisController],
  providers: [EmisService],
  exports: [EmisService],
})
export class EmisModule {}
