import {
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { ListDocumentsQueryDto } from './documents.dto';
import { DocumentsService } from './documents.service';

@ApiTags('Documents')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 20 * 1024 * 1024 },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { file: { type: 'string', format: 'binary' } },
      required: ['file'],
    },
  })
  @ApiOperation({ summary: 'Upload a PDF or TXT document for background ingestion' })
  upload(@CurrentUser() user: AuthenticatedUser, @UploadedFile() file: Express.Multer.File) {
    return this.documents.upload(user.id, file);
  }

  @Get()
  @ApiOperation({ summary: 'List user documents with search, filter, sort, and pagination' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: ListDocumentsQueryDto) {
    return this.documents.list(user.id, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get document details, preview chunks, and ingestion jobs' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documents.getById(user.id, id);
  }

  @Get(':id/download')
  @ApiOperation({ summary: 'Download the original uploaded document' })
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const { document, buffer } = await this.documents.download(user.id, id);
    res.setHeader('Content-Type', document.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(document.name)}"`);
    res.send(buffer);
  }

  @Post(':id/retry')
  @ApiOperation({ summary: 'Retry ingestion for a failed or queued document' })
  retry(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documents.retry(user.id, id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a document and its vector chunks' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documents.remove(user.id, id);
  }
}
