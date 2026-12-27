import NamedOption from './NamedOption';

const texts = {
    create: 'ახალი ბეჭდვის მეთოდი',
    edit: 'ბეჭდვის მეთოდის რედაქტირება',
    list: 'ბეჭდვის მეთოდი',
    empty: 'ჯერ არაა დამატებული ბეჭდვის მეთოდი',
    placeholder: 'მაგ: აბრეშუმოგრაფია, ციფრული ბეჭდვა',
};

export default function PrintType() {
    return <NamedOption endpoint="print-types" texts={texts} />;
}
