const { parseSize } = require('../../../../modules/tasks/core/parsers');

describe('parseSize', () => {
    it('returns undefined when size is undefined, so update skips the field', () => {
        expect(parseSize(undefined)).toBeUndefined();
    });

    it('returns null when size is null', () => {
        expect(parseSize(null)).toBeNull();
    });

    it('returns null when size is an empty string', () => {
        expect(parseSize('')).toBeNull();
    });

    it.each(['unset', 'UNSET', 'Unset'])(
        'returns null for %s (case-insensitive)',
        (value) => {
            expect(parseSize(value)).toBeNull();
        }
    );

    it('uppercases and trims a lowercase label', () => {
        expect(parseSize('m')).toBe('M');
    });

    it('trims surrounding whitespace', () => {
        expect(parseSize('  l  ')).toBe('L');
    });

    it.each(['S', 'M', 'L', 'XL'])(
        'passes through a valid %s unchanged',
        (size) => {
            expect(parseSize(size)).toBe(size);
        }
    );

    it('passes an invalid label through uppercased for the model validator to reject', () => {
        expect(parseSize('xxl')).toBe('XXL');
    });
});
