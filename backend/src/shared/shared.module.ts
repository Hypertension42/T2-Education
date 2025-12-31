import { Module, Global } from '@nestjs/common';
import { FileStorageService } from './services/file-storage.service';

/**
 * 共享模块
 * 提供全局可用的公共服务
 */
@Global()
@Module({
  providers: [FileStorageService],
  exports: [FileStorageService],
})
export class SharedModule {}
