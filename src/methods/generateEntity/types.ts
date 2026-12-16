import { EntityStore } from '@/classes/EntityStore';
import {
  AsyncEntityCallbackGenerator,
  AsyncEntityGenerator,
  EntityGenerator,
  EntityGeneratorValues,
  Promisable,
  Yield,
} from '@/types';

export interface GenerateEntityOptions<T, TResult, TReturn = EntityGeneratorValues<T, TResult>> {
  onCreate?(newEntity: Yield<T>, oldEntity: T): T;

  onYield?(newEntity: T, oldEntity: T): T;

  onGenerate?(entity: T, result: TResult): TReturn;
}

export interface EntityGeneratorHandler {
  <T, TResult = Yield<T> | void, TReturn = EntityGeneratorValues<T, TResult>>(
    entity: T | EntityStore<T>,
    generator: EntityGenerator<T, TResult>,
    options?: GenerateEntityOptions<T, TResult, TReturn>,
  ): TReturn;

  <T, TResult = Yield<T> | void, TReturn = EntityGeneratorValues<T, TResult>>(
    entity: T | EntityStore<T>,
    generator: AsyncEntityCallbackGenerator<T, TResult>,
    options?: GenerateEntityOptions<T, TResult, TReturn>,
  ): Promisable<TReturn>;

  <T, TResult = Yield<T> | void, TReturn = EntityGeneratorValues<T, TResult>>(
    entity: T | EntityStore<T>,
    generator: AsyncEntityGenerator<T, TResult>,
    options?: GenerateEntityOptions<T, TResult, TReturn>,
  ): Promise<TReturn>;
}
