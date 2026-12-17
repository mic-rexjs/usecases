import { generateEntity } from '.';
import { describe, expect, jest, test } from '@jest/globals';
import { AsyncEntityCallbackGenerator, AsyncEntityGenerator, EntityGenerator } from '@/types';

const reducer = function* (): EntityGenerator<number, string> {
  const newEntity1 = yield 1;
  const newEntity2 = yield newEntity1 + 1;

  return 'xyz' + newEntity2;
};

const reducerAsync = async function* (): AsyncEntityGenerator<number, string> {
  await Promise.resolve(null);
  const newEntity1 = yield 1;
  await Promise.resolve(null);
  const newEntity2 = yield newEntity1 + 1;

  return 'xyz' + newEntity2;
};

const reducerWithYieldCallback = function* (entity: number): EntityGenerator<number, number> {
  void entity;

  yield (currentEntity): number => {
    return currentEntity + 10;
  };

  const newEntity = yield (currentEntity: number): number => {
    return currentEntity + 100;
  };

  return yield newEntity + 1000;
};

const reducerWithYieldAsyncCallback = async function* (entity: number): AsyncEntityGenerator<number, number> {
  void entity;
  await Promise.resolve(null);

  yield (currentEntity): number => {
    return currentEntity + 10;
  };

  await Promise.resolve(null);

  const newEntity = yield (currentEntity: number): number => {
    return currentEntity + 100;
  };

  return yield newEntity + 1000;
};

const reducerWithYieldIterator = function* (entity: number): EntityGenerator<number, number> {
  const newEntity = yield entity + 50;
  const value = yield* reducerWithYieldCallback(newEntity);

  return value + 500;
};

const entityGeneratorFullTestReducer = function* (entity: number): EntityGenerator<number, number> {
  yield entity + 1;

  yield function* (currentEntity: number): EntityGenerator<number, void> {
    yield currentEntity + 2;

    const newEntity1 = yield (e: number): number => {
      return e + 3;
    };

    yield newEntity1 + 4;

    const newEntity2 = yield function* (e1: number): EntityGenerator<number, void> {
      yield e1 + 5;

      yield (e2: number): number => {
        return e2 + 6;
      };
    };

    yield newEntity2 + 7;
  };

  const newEntity = yield function* (currentEntity: number): EntityGenerator<number, void> {
    const e = yield currentEntity + 8;

    yield e + 9;
  };

  return newEntity + 10;
};

const asyncEntityCallbackGeneratorFullTestReducer = function* (
  entity: number,
): AsyncEntityCallbackGenerator<number, number> {
  // 这里是同步
  yield entity + 1;

  let newEntity = yield async function* (currentEntity: number): AsyncEntityGenerator<number, void> {
    // 这里是异步
    yield currentEntity + 2;

    yield async function* (e: number): AsyncEntityGenerator<number, void> {
      // 这里是异步
      const e1 = yield e + 3;

      // 这里是异步
      yield e1 + 4;
    };

    const e1 = yield function* (e: number): EntityGenerator<number, void> {
      // 备注1：这里是异步，因为上面是跟着 `async generator`，所有 `yield`之后， 还有异步的 `done()` 要执行
      const e2 = yield e + 5;

      // 这里是同步
      yield e2 + 6;

      // 这里是同步
      yield (e3: number): number => {
        return e3 + 7;
      };
    };

    // 这里是异步
    yield e1 + 8;
  };

  // 这里是异步，见 “备注1”
  newEntity = yield newEntity + 9;

  // 这里是同步
  yield newEntity + 10;

  yield function* (currentEntity: number): EntityGenerator<number, void> {
    // 这里是同步
    const e = yield currentEntity + 11;

    // 这里是同步
    yield e + 12;
  };

  yield async function* (currentEntity: number): AsyncEntityGenerator<number, void> {
    // 这里是异步
    const e = yield currentEntity + 13;

    // 这里是异步
    yield e + 14;
  };

  newEntity = yield function* (): AsyncEntityCallbackGenerator<number, void> {
    // 这里是异步，见 “备注1”
    let e1 = yield async (e: number): Promise<number> => {
      return await Promise.resolve(e + 15);
    };

    // 这里是同步，因为上面不是 `async generator`，`yield` 之后，没有需要等待异步的 `done()`
    e1 = yield e1 + 16;

    // 这里是同步
    yield e1 + 17;
  };

  return newEntity + 18;
};

const asyncEntityGeneratorFullTestReducer = async function* (entity: number): AsyncEntityGenerator<number, number> {
  yield entity + 1;

  let newEntity = yield async function* (currentEntity: number): AsyncEntityGenerator<number, void> {
    const e = yield currentEntity + 2;

    yield e + 3;
  };

  newEntity = yield newEntity + 4;
  yield newEntity + 5;

  yield function* (currentEntity: number): EntityGenerator<number, void> {
    // 这里是异步，因为外面是异步进来的
    let e = yield currentEntity + 6;

    // 这里是同步
    e = yield e + 7;
    // 这里是同步
    yield e + 8;
  };

  newEntity = yield function* (): AsyncEntityCallbackGenerator<number, void> {
    const e1 = yield async (e: number): Promise<number> => {
      return await Promise.resolve(e + 9);
    };

    yield e1 + 10;
  };

  return newEntity + 11;
};

describe('generateEntity', (): void => {
  test('`values` type should be `array` with sync mode', (): void => {
    const gen = reducer();
    const values = generateEntity(1, gen);

    expect(Array.isArray(values)).toBe(true);
  });

  test('`values` type should be `array` with async mode', (): void => {
    const gen = reducerAsync();
    const promise = generateEntity(1, gen);

    expect(promise instanceof Promise).toBe(true);
  });

  test('`values.length` should be `2` with sync mode', (): void => {
    const gen = reducer();
    const values = generateEntity(1, gen);

    expect(values).toHaveLength(2);
  });

  test('`values.length` should be `2` with async mode', async (): Promise<void> => {
    const gen = reducerAsync();
    const values = await generateEntity(1, gen);

    expect(values).toHaveLength(2);
  });

  test('check `values` with sync mode', (): void => {
    const gen = reducer();
    const [entity, result] = generateEntity(1, gen);

    expect(entity).toBe(2);
    expect(result).toBe('xyz2');
  });

  test('check `values` with async mode', async (): Promise<void> => {
    const gen = reducerAsync();
    const [entity, result] = await generateEntity(1, gen);

    expect(entity).toBe(2);
    expect(result).toBe('xyz2');
  });

  test('check `values` after yield entity callback with sync mode', (): void => {
    const gen = reducerWithYieldCallback(1);
    const [entity, result] = generateEntity(1, gen);

    expect(entity).toBe(1111);
    expect(result).toBe(1111);
  });

  test('check `values` after yield async entity callback with async mode', async (): Promise<void> => {
    const gen = reducerWithYieldCallback(1);
    const [entity, result] = await generateEntity(1, gen);

    expect(entity).toBe(1111);
    expect(result).toBe(1111);
  });

  test('check `values` with yield* mode', (): void => {
    const gen = reducerWithYieldIterator(1);
    const [entity, result] = generateEntity(1, gen);

    expect(entity).toBe(1161);
    expect(result).toBe(1661);
  });

  test('full test for entity generator', (): void => {
    const onYield = jest.fn((newValue: number, oldValue: number): number => {
      void oldValue;
      return newValue;
    });

    const gen = entityGeneratorFullTestReducer(1);
    const [entity, result] = generateEntity(1, gen, { onYield });

    expect(onYield).toHaveBeenCalledTimes(9);
    expect(onYield).toHaveBeenNthCalledWith(1, 2, 1);
    expect(onYield).toHaveBeenNthCalledWith(2, 4, 2);
    expect(onYield).toHaveBeenNthCalledWith(3, 7, 4);
    expect(onYield).toHaveBeenNthCalledWith(4, 11, 7);
    expect(onYield).toHaveBeenNthCalledWith(5, 16, 11);
    expect(onYield).toHaveBeenNthCalledWith(6, 22, 16);
    expect(onYield).toHaveBeenNthCalledWith(7, 29, 22);
    expect(onYield).toHaveBeenNthCalledWith(8, 37, 29);
    expect(onYield).toHaveBeenNthCalledWith(9, 46, 37);

    expect(entity).toBe(46);
    expect(result).toBe(56);
  });

  test('full test for async entity callback generator', async (): Promise<void> => {
    let resetPromise: Promise<void> | null = null;
    let isAfterAsync = false;

    const gen = asyncEntityCallbackGeneratorFullTestReducer(1);

    const resetAsyncTag = async (): Promise<void> => {
      if (resetPromise !== null) {
        return;
      }

      isAfterAsync = false;

      resetPromise = Promise.resolve();

      await resetPromise;

      resetPromise = null;
      isAfterAsync = true;
    };

    const onYield = jest.fn((value: number, isAsync: boolean): void => {
      void value;
      void isAsync;
    });

    const [entity, result] = await generateEntity(1, gen, {
      onYield(newEntity: number): number {
        onYield(newEntity, isAfterAsync);
        resetAsyncTag();
        return newEntity;
      },
    });

    expect(onYield).toHaveBeenCalledTimes(17);
    expect(onYield).toHaveBeenNthCalledWith(1, 2, false);
    expect(onYield).toHaveBeenNthCalledWith(2, 4, true);
    expect(onYield).toHaveBeenNthCalledWith(3, 7, true);
    expect(onYield).toHaveBeenNthCalledWith(4, 11, true);
    expect(onYield).toHaveBeenNthCalledWith(5, 16, true);
    expect(onYield).toHaveBeenNthCalledWith(6, 22, false);
    expect(onYield).toHaveBeenNthCalledWith(7, 29, false);
    expect(onYield).toHaveBeenNthCalledWith(8, 37, true);
    expect(onYield).toHaveBeenNthCalledWith(9, 46, true);
    expect(onYield).toHaveBeenNthCalledWith(10, 56, false);
    expect(onYield).toHaveBeenNthCalledWith(11, 67, false);
    expect(onYield).toHaveBeenNthCalledWith(12, 79, false);
    expect(onYield).toHaveBeenNthCalledWith(13, 92, true);
    expect(onYield).toHaveBeenNthCalledWith(14, 106, true);
    expect(onYield).toHaveBeenNthCalledWith(15, 121, true);
    expect(onYield).toHaveBeenNthCalledWith(16, 137, false);
    expect(onYield).toHaveBeenNthCalledWith(17, 154, false);

    expect(entity).toBe(154);
    expect(result).toBe(172);
  });

  test('full test for async entity generator', async (): Promise<void> => {
    let resetPromise: Promise<void> | null = null;
    let isAfterAsync = true;

    const gen = asyncEntityGeneratorFullTestReducer(1);

    const resetAsyncTag = async (): Promise<void> => {
      if (resetPromise !== null) {
        return;
      }

      isAfterAsync = false;

      resetPromise = Promise.resolve();

      await resetPromise;

      resetPromise = null;
      isAfterAsync = true;
    };

    const onYield = jest.fn((value: number, isAsync: boolean): void => {
      void value;
      void isAsync;
    });

    const [entity, result] = await generateEntity(1, gen, {
      onYield(newEntity: number): number {
        onYield(newEntity, isAfterAsync);
        resetAsyncTag();
        return newEntity;
      },
    });

    expect(onYield).toHaveBeenCalledTimes(10);
    expect(onYield).toHaveBeenNthCalledWith(1, 2, true);
    expect(onYield).toHaveBeenNthCalledWith(2, 4, true);
    expect(onYield).toHaveBeenNthCalledWith(3, 7, true);
    expect(onYield).toHaveBeenNthCalledWith(4, 11, true);
    expect(onYield).toHaveBeenNthCalledWith(5, 16, true);
    expect(onYield).toHaveBeenNthCalledWith(6, 22, true);
    expect(onYield).toHaveBeenNthCalledWith(7, 29, false);
    expect(onYield).toHaveBeenNthCalledWith(8, 37, false);
    expect(onYield).toHaveBeenNthCalledWith(9, 46, true);
    expect(onYield).toHaveBeenNthCalledWith(10, 56, false);
    expect(entity).toBe(56);
    expect(result).toBe(67);
  });

  test('`options.onCreate` should work with sync mode', (): void => {
    const onCreate = jest.fn((currentEntity: number, oldEntity: number): number => {
      void oldEntity;
      return currentEntity + 5;
    });

    const gen = reducerWithYieldCallback(1);
    const [entity, result] = generateEntity(1, gen, { onCreate });

    expect(entity).toBe(1126);
    expect(entity).toBe(result);
    expect(onCreate).toHaveBeenCalledTimes(3);
    expect(onCreate).toHaveBeenNthCalledWith(1, 11, 1);
    expect(onCreate).toHaveBeenNthCalledWith(2, 116, 16);
    expect(onCreate).toHaveBeenNthCalledWith(3, 1121, 121);
  });

  test('`options.onCreate` should work with async mode', async (): Promise<void> => {
    const onCreate = jest.fn((currentEntity: number, oldEntity: number): number => {
      void oldEntity;
      return currentEntity + 5;
    });

    const gen = reducerWithYieldAsyncCallback(1);
    const [entity, result] = await generateEntity(1, gen, { onCreate });

    expect(entity).toBe(1126);
    expect(entity).toBe(result);
    expect(onCreate).toHaveBeenCalledTimes(3);
    expect(onCreate).toHaveBeenNthCalledWith(1, 11, 1);
    expect(onCreate).toHaveBeenNthCalledWith(2, 116, 16);
    expect(onCreate).toHaveBeenNthCalledWith(3, 1121, 121);
  });

  test('`options.onYield` should work with sync mode', (): void => {
    const onYield = jest.fn((currentEntity: number, oldEntity: number): number => {
      void oldEntity;
      return currentEntity + 5;
    });

    const gen = reducerWithYieldCallback(1);
    const [entity, result] = generateEntity(1, gen, { onYield });

    expect(entity).toBe(1126);
    expect(entity).toBe(result);
    expect(onYield).toHaveBeenCalledTimes(3);
    expect(onYield).toHaveBeenNthCalledWith(1, 11, 1);
    expect(onYield).toHaveBeenNthCalledWith(2, 116, 16);
    expect(onYield).toHaveBeenNthCalledWith(3, 1121, 121);
  });

  test('`options.onYield` should work with async mode', async (): Promise<void> => {
    const onYield = jest.fn((currentEntity: number, oldEntity: number): number => {
      void oldEntity;
      return currentEntity + 5;
    });

    const gen = reducerWithYieldAsyncCallback(1);
    const [entity, result] = await generateEntity(1, gen, { onYield });

    expect(entity).toBe(1126);
    expect(entity).toBe(result);
    expect(onYield).toHaveBeenCalledTimes(3);
    expect(onYield).toHaveBeenNthCalledWith(1, 11, 1);
    expect(onYield).toHaveBeenNthCalledWith(2, 116, 16);
    expect(onYield).toHaveBeenNthCalledWith(3, 1121, 121);
  });
});
