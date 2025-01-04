import { DynamicModule, Provider } from '@nestjs/common';
import { getDataSourceToken, getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, EntityTarget } from 'typeorm';
import { CUSTOM_REPOSITORY } from './typeorm-ex.decorator';

export class TypeOrmExModule {
  static forCustomRepository<T>(repositories: Function[]): DynamicModule {
    const providers: Provider[] = repositories.map((repository) => {
      return {
        provide: repository,
        useFactory: (dataSource: DataSource) => {
          const entity = Reflect.getMetadata(CUSTOM_REPOSITORY, repository);
          const baseRepository = dataSource.getRepository(entity);
          return new (repository as any)(baseRepository.target, baseRepository.manager, baseRepository.queryRunner);
        },
        inject: [getDataSourceToken()],
      };
    });

    return {
      module: TypeOrmExModule,
      providers,
      exports: providers,
    };
  }
}