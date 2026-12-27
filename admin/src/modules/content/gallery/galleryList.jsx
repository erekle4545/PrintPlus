import React, { useContext } from "react";
import { Context } from "../../../store/context/context";
import { translate } from "../../../store/hooks/useMix";
import { RouteLinks } from "../../../store/hooks/useRouteLinks";
import EntityList from "../../../components/ui/EntityList";

const GalleryList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="gallery"
            title={translate('allGallery', state.lang.code)}
            createLink={RouteLinks.createGallery}
        />
    );
};

export default GalleryList;
