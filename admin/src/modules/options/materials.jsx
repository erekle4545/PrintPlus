import { useContext, useEffect, useState } from 'react';
import useHttp from '@/store/hooks/http/useHttp.jsx';
import UseFileManager from '@/store/hooks/global/useFileManager';
import { Context } from '@/store/context/context';
import Thumb from '@/components/ui/Thumb';
import NamedOption from './NamedOption';

const texts = {
    create: 'ახალი მასალა',
    edit: 'მასალის რედაქტირება',
    list: 'მასალები',
    empty: 'ჯერ არაა დამატებული მასალები',
    placeholder: 'მაგ: ბამბა, პოლიესტერი',
};

const leadColumns = [
    {
        title: 'ფოტო',
        width: 80,
        render: (_, item) => <Thumb path={item.covers?.[0]?.path} alt={item.name} />,
    },
];

export default function Materials() {
    const { state } = useContext(Context);
    const http = useHttp();
    const [coverTypes, setCoverTypes] = useState([]);
    const [updatedCovers, setUpdatedCovers] = useState([]);

    useEffect(() => {
        http.get('options/page').then((response) => {
            if (response.status === 200) setCoverTypes(response.data.data.coverTypes);
        }).catch((error) => {
            console.error('შეცდომა cover types-ის ჩატვირთვისას:', error);
        });
    }, []);

    // რედაქტირებისას არსებული ფოტოები ფორმაში უნდა ჩაიტვირთოს, თორემ განახლება მათ წაშლის
    const fillCovers = (material) => setUpdatedCovers((material?.covers ?? []).map((cover) => ({
        ...cover,
        output_path: cover.output_path ?? cover.path,
        cover_type: cover.pivot?.cover_type || cover.cover_type || 1,
    })));

    const getPayload = () => {
        const covers = Array.isArray(state.selected_covers) ? state.selected_covers : null;
        return {
            cover_id: covers && covers.map((item) => item.id),
            cover_type: covers && covers.map((item) => item.coverType),
        };
    };

    return (
        <NamedOption
            endpoint="materials"
            texts={texts}
            leadColumns={leadColumns}
            fields={<UseFileManager coverTypes={coverTypes} updateData={updatedCovers} editing />}
            getPayload={getPayload}
            onFill={fillCovers}
        />
    );
}
