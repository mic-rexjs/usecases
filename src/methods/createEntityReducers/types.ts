import { GenerateEntityOptions } from '../generateEntity/types';
import { EntityStore } from '@/classes/EntityStore';
import {
  AsyncEntityCallbackGenerator,
  AsyncEntityGenerator,
  EntityGenerator,
  EntityGeneratorValues,
  EntityReducer,
  EntityReducerMap,
  InferableEntityUseCase,
  Promisable,
  ReducerKeys,
} from '@/types';

export interface CreateEntityReducersOwnOptions<
  T,
  TOptions extends object,
  TResult = unknown,
  TNewResult = TResult,
> extends GenerateEntityOptions<T, TResult, TNewResult> {
  options?: TOptions;

  onReturn?(result: TResult): TNewResult;
}

export type CreateEntityReducersOptions<T, TOptions extends object> = TOptions &
  CreateEntityReducersOwnOptions<T, TOptions>;

export type FlattenedEntityReducer<T, TReducer extends EntityReducer<T>> = TReducer extends (
  // 不能使用 `entity: T`， 因为 `TEntity` 不完全等于 `T`
  entity: infer TEntity,
  ...args: infer TArgs
) => infer TReturn
  ? /**
     * 以下关于 `T` 的使用解释：
     * 使用 `T` 是因为它为基础类型判断，
     * 如果使用 `TEntity`，那么在没有 `entity` 参数的情况下（也可以说是 `reducer` 没有任何参数的情况），
     * `AsyncEntityCallbackGenerator` 会被判定为 `EntityGenerator`。
     */
    TReturn extends AsyncEntityGenerator<T, infer TResult>
    ? (entity: TEntity, ...args: TArgs) => Promise<EntityGeneratorValues<TEntity, TResult>>
    : TReturn extends EntityGenerator<T, infer TResult>
      ? (entity: TEntity, ...args: TArgs) => EntityGeneratorValues<TEntity, TResult>
      : TReturn extends AsyncEntityCallbackGenerator<T, infer TResult>
        ? (entity: TEntity, ...args: TArgs) => Promisable<EntityGeneratorValues<TEntity, TResult>>
        : TReducer
  : never;

export type FlattenedEntityReducers<T, TEntityReducers extends EntityReducerMap<T>> = {
  [K in ReducerKeys<TEntityReducers>]: FlattenedEntityReducer<T, TEntityReducers[K]>;
};

export type ScopedEntityReducer<T, TReducer extends EntityReducer<T>> = TReducer extends (
  // 不能使用 `entity: T`， 因为 `TEntity` 不完全等于 `T`
  entity: infer TEntity,
  ...args: infer TArgs
) => infer TReturn
  ? // 以下关于 `T`的使用，与 `FlattenedEntityReducer` 的注释同理
    TReturn extends AsyncEntityGenerator<T, infer TResult>
    ? (...args: TArgs) => Promise<EntityGeneratorValues<TEntity, TResult>>
    : TReturn extends EntityGenerator<T, infer TResult>
      ? (...args: TArgs) => EntityGeneratorValues<TEntity, TResult>
      : TReturn extends AsyncEntityCallbackGenerator<T, infer TResult>
        ? (...args: TArgs) => Promisable<EntityGeneratorValues<TEntity, TResult>>
        : (...args: TArgs) => TReturn
  : never;

export type ScopedEntityReducers<T, TEntityReducers extends EntityReducerMap<T>> = {
  [K in ReducerKeys<TEntityReducers>]: ScopedEntityReducer<T, TEntityReducers[K]>;
};

export interface EntityReducersCreator {
  <
    T,
    TEntityReducers extends EntityReducerMap<T>,
    TUseCaseOptions extends object = object,
    TReturnedReducers = FlattenedEntityReducers<T, TEntityReducers>,
  >(
    usecase: InferableEntityUseCase<T, TEntityReducers, TUseCaseOptions>,
    options?: CreateEntityReducersOptions<T, TUseCaseOptions>,
  ): TReturnedReducers;

  <
    T,
    TEntityReducers extends EntityReducerMap<T>,
    TUseCaseOptions extends object = object,
    TReturnedReducers = ScopedEntityReducers<T, TEntityReducers>,
  >(
    initailEntity: T | EntityStore<T>,
    usecase: InferableEntityUseCase<T, TEntityReducers, TUseCaseOptions>,
    options?: CreateEntityReducersOptions<T, TUseCaseOptions>,
  ): TReturnedReducers;
}
