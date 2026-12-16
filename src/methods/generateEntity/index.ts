import { createEntity } from '../createEntity';
import { getGeneratorType } from '../getGeneratorType';
import { isGenerator } from '../isGenerator';
import { EntityGeneratorHandler, GenerateEntityOptions } from './types';
import { EntityStore } from '@/classes/EntityStore';
import {
  AsyncEntityCallbackGenerator,
  AsyncEntityGenerator,
  EntityCallback,
  EntityGenerator,
  EntityGeneratorValues,
  Yield,
  YieldAsyncableCallback,
} from '@/types';

export const generateEntity = (<T, TResult, TReturn = EntityGeneratorValues<T, TResult>>(
  entity: T | EntityStore<T>,
  generator: EntityGenerator<T, TResult> | AsyncEntityGenerator<T, TResult> | AsyncEntityCallbackGenerator<T, TResult>,
  options: GenerateEntityOptions<T, TResult, TReturn> = {},
): TReturn | Promise<TReturn> => {
  const isStore = entity instanceof EntityStore;
  const store = isStore ? entity : new EntityStore(entity);
  const results: TResult[] = [];
  const isAsync = isGenerator(generator, Symbol.asyncIterator);

  const {
    onCreate = (newEntity: Yield<T>, oldEntity: T): T => {
      return createEntity(oldEntity, newEntity);
    },
    onYield = (newEntity: T): T => {
      return newEntity;
    },
    onGenerate = (newEntity: T, result: TResult): TReturn => {
      return [newEntity, result] as TReturn;
    },
  } = options;

  const generate = async (): Promise<EntityGeneratorValues<T, TResult>> => {
    for (;;) {
      const ret = generator.next(store.value);
      const syncRet = ret as IteratorResult<T | EntityCallback<T>, TResult>;
      const asyncRet = ret as Promise<IteratorResult<T | EntityCallback<T>, TResult>>;
      const { value, done } = isAsync ? await asyncRet : syncRet;
      const { value: currentEntity } = store;

      if (done) {
        results[0] = value;
        return [currentEntity, value];
      }

      let partialEntity = value as Yield<T>;
      const isCallbackFn = typeof value === 'function';

      callbackBlock: if (isCallbackFn) {
        const callbackReturn = (value as YieldAsyncableCallback<T>)(currentEntity);

        // `AsyncEntityCallback` 模式
        if (callbackReturn instanceof Promise) {
          partialEntity = await callbackReturn;
          break callbackBlock;
        }

        const callbackGeneratorType = getGeneratorType(callbackReturn);

        // `EntityCallback` 模式
        if (callbackGeneratorType === null) {
          partialEntity = callbackReturn as T;
          break callbackBlock;
        }

        const nextOptions: GenerateEntityOptions<T, void> = { onCreate, onYield };

        // `EntityGeneratorCallback` 模式
        if (callbackGeneratorType === Symbol.iterator) {
          generateEntity(store, callbackReturn as EntityGenerator<T>, nextOptions);
          continue;
        }

        // `AsyncEntityGeneratorCallback` 模式
        await generateEntity(store, callbackReturn as AsyncEntityGenerator<T>, nextOptions);
        continue;
      }

      // 上面有 `promise`，不能直接用 `currentEntity`
      const { value: oldEntity } = store;
      const createdEntity = onCreate(partialEntity, oldEntity);
      const yieldedEntity = onYield(createdEntity, oldEntity);

      store.setValue(yieldedEntity);
    }
  };

  const promise = generate();

  if (results.length > 0) {
    return onGenerate(store.value, results[0]);
  }

  return promise.then(([newEntity, result]: EntityGeneratorValues<T, TResult>): TReturn => {
    return onGenerate(newEntity, result) as TReturn;
  });
}) as EntityGeneratorHandler;
