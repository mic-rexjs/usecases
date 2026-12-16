import { getGeneratorType } from '../getGeneratorType';

export const isGenerator = <T>(target: T, targetType?: symbol): boolean => {
  const type = getGeneratorType(target);

  if (typeof targetType === 'undefined') {
    return type !== null;
  }

  return type === targetType;
};
