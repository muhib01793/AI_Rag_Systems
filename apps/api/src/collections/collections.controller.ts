import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { CollectionDocumentDto, CreateCollectionDto, UpdateCollectionDto } from './collections.dto';
import { CollectionsService } from './collections.service';

@ApiTags('Collections')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api/v1/collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get()
  @ApiOperation({ summary: 'List user collections' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.collections.list(user.id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a document collection' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() input: CreateCollectionDto) {
    return this.collections.create(user.id, input);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get collection details and documents' })
  getById(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.collections.getById(user.id, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a collection' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: UpdateCollectionDto,
  ) {
    return this.collections.update(user.id, id, input);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a collection' })
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.collections.remove(user.id, id);
  }

  @Post(':id/documents')
  @ApiOperation({ summary: 'Add a document to a collection' })
  addDocument(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() input: CollectionDocumentDto,
  ) {
    return this.collections.addDocument(user.id, id, input.documentId);
  }

  @Delete(':id/documents/:documentId')
  @ApiOperation({ summary: 'Remove a document from a collection' })
  removeDocument(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Param('documentId') documentId: string,
  ) {
    return this.collections.removeDocument(user.id, id, documentId);
  }
}
