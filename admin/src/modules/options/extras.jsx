import NamedOption from './NamedOption';

const texts = {
    create: 'ახალი დამატებითი',
    edit: 'დამატებითის რედაქტირება',
    list: 'დამატებითი სერვისები',
    empty: 'ჯერ არაა დამატებული დამატებითი სერვისები',
    placeholder: 'მაგ: სწრაფი მიწოდება, დიზაინის კორექტირება',
};

export default function Extras() {
    return <NamedOption endpoint="extras" texts={texts} />;
}
