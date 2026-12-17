import {
  createTask,
  toggleTask,
  addTask,
  removeTask,
  findTask,
  countActive,
  summarizeTasks,
  loadTasks,
  scheduleAutosave,
} from './todo';

describe('Todo module', () => {
  describe('createTask', () => {
    test('создаёт задачу с валидным названием', () => {
      const task = createTask('Изучить Jest');
      expect(task).toEqual({ title: 'Изучить Jest', done: false });
    });

    test.each([
      ['пустая строка', ''],
      ['строка из пробелов', '   '],
      ['undefined', undefined],
      ['null', null],
      ['число', 123],
    ])('бросает ошибку, если передано: %s', (_, invalidTitle) => {
      expect(() => createTask(invalidTitle)).toThrow('Название задачи обязательно');
    });
  });

  describe('toggleTask', () => {
    test('инвертирует статус done и не мутирует исходный объект', () => {
      const original = { title: 'Купить молоко', done: false };
      const toggled = toggleTask(original);

      expect(toggled).toEqual({ title: 'Купить молоко', done: true });
      expect(original).toEqual({ title: 'Купить молоко', done: false });
      expect(toggled).not.toBe(original);
    });
  });

  describe('addTask', () => {
    test('возвращает новый массив с добавленной задачей без мутации исходного', () => {
      const initialTasks = [{ title: 'Задача 1', done: false }];
      const updatedTasks = addTask(initialTasks, 'Задача 2');

      expect(updatedTasks).toEqual([
        { title: 'Задача 1', done: false },
        { title: 'Задача 2', done: false },
      ]);
      expect(initialTasks).toHaveLength(1);
      expect(updatedTasks).not.toBe(initialTasks);
    });
  });

  describe('removeTask', () => {
    test('удаляет задачу по названию и не мутирует исходный массив', () => {
      const initialTasks = [
        { title: 'Задача 1', done: false },
        { title: 'Задача 2', done: true },
      ];
      const updatedTasks = removeTask(initialTasks, 'Задача 1');

      expect(updatedTasks).toEqual([{ title: 'Задача 2', done: true }]);
      expect(initialTasks).toHaveLength(2);
      expect(updatedTasks).not.toBe(initialTasks);
    });
  });

  describe('findTask', () => {
    const tasks = [
      { title: 'Написать код', done: true },
      { title: 'Написать тесты', done: false },
    ];

    test('находит существующую задачу по названию', () => {
      expect(findTask(tasks, 'Написать тесты')).toEqual({
        title: 'Написать тесты',
        done: false,
      });
    });

    test('возвращает undefined, если задача не найдена', () => {
      expect(findTask(tasks, 'Несуществующая задача')).toBeUndefined();
    });
  });

  describe('countActive', () => {
    test('подсчитывает количество невыполненных задач', () => {
      const tasks = [
        { title: 'Задача 1', done: false },
        { title: 'Задача 2', done: true },
        { title: 'Задача 3', done: false },
      ];
      expect(countActive(tasks)).toBe(2);
    });
  });

  describe('summarizeTasks', () => {
    test('формирует корректную сводку по задачам (с проверкой снимком)', () => {
      const tasks = [
        { title: 'Спроектировать API', done: true },
        { title: 'Покрыть тестами', done: false },
        { title: 'Настроить CI', done: false },
      ];

      const summary = summarizeTasks(tasks);
      expect(summary).toMatchSnapshot();
    });
  });

  describe('loadTasks', () => {
    test('загружает названия из API и преобразует их в задачи', async () => {
      const mockApi = {
        fetchTitles: jest.fn().mockResolvedValue(['Задача А', 'Задача Б']),
      };

      const result = await loadTasks(mockApi);

      expect(mockApi.fetchTitles).toHaveBeenCalledTimes(1);
      expect(result).toEqual([
        { title: 'Задача А', done: false },
        { title: 'Задача Б', done: false },
      ]);
    });

    test('пробрасывает сетевую ошибку при сбое API', async () => {
      const mockApi = {
        fetchTitles: jest.fn().mockRejectedValue(new Error('Network Error')),
      };

      await expect(loadTasks(mockApi)).rejects.toThrow('Network Error');
      expect(mockApi.fetchTitles).toHaveBeenCalledTimes(1);
    });
  });

  describe('scheduleAutosave', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('вызывает storage.save с задачами по истечении заданного времени', () => {
      const mockStorage = { save: jest.fn() };
      const tasks = [{ title: 'Автосохранение', done: false }];

      const timerId = scheduleAutosave(mockStorage, tasks, 2000);

      expect(timerId).toBeDefined();
      expect(mockStorage.save).not.toHaveBeenCalled();

      jest.advanceTimersByTime(1999);
      expect(mockStorage.save).not.toHaveBeenCalled();

      jest.advanceTimersByTime(1);
      expect(mockStorage.save).toHaveBeenCalledTimes(1);
      expect(mockStorage.save).toHaveBeenCalledWith(tasks);
    });

    test('использует задержку 1000 мс по умолчанию', () => {
      const mockStorage = { save: jest.fn() };
      const tasks = [{ title: 'Дефолт', done: false }];

      scheduleAutosave(mockStorage, tasks);

      jest.advanceTimersByTime(1000);
      expect(mockStorage.save).toHaveBeenCalledWith(tasks);
    });
  });
});