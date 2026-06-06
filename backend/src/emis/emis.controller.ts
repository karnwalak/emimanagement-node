import {
  Controller, Get, Patch, Param, Body, Query, UseGuards,
  UseInterceptors, UploadedFile, ParseIntPipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { join, extname } from 'path';
import { v4 as uuid } from 'uuid';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { EmisService } from './emis.service';
import { UpdateEmiDto } from './dto/update-emi.dto';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('EMIs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('loans/:loanId/emis')
export class EmisController {
  constructor(private readonly emisService: EmisService) {}

  @Get()
  @ApiOperation({ summary: 'Get EMI schedule for a loan' })
  getEmiSchedule(
    @CurrentUser('_id') userId: string,
    @Param('loanId') loanId: string,
    @Query() query: any,
  ) {
    return this.emisService.getEmiSchedule(userId, loanId, query);
  }

  @Patch(':emiNumber')
  @ApiOperation({ summary: 'Update EMI payment status' })
  @UseInterceptors(
    FileInterceptor('paymentProof', {
      storage: diskStorage({
        destination: (req, file, cb) => {
          const userId = (req as any).user?._id;
          const dir = join(process.cwd(), 'uploads', 'proofs', userId?.toString() || 'unknown');
          require('fs').mkdirSync(dir, { recursive: true });
          cb(null, dir);
        },
        filename: (req, file, cb) => cb(null, `${uuid()}${extname(file.originalname)}`),
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  updateEmi(
    @CurrentUser('_id') userId: string,
    @Param('loanId') loanId: string,
    @Param('emiNumber', ParseIntPipe) emiNumber: number,
    @Body() dto: UpdateEmiDto,
    @UploadedFile() proofFile?: Express.Multer.File,
  ) {
    return this.emisService.updateEmi(userId, loanId, emiNumber, dto, proofFile);
  }
}
