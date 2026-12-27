import React, { useContext } from "react";
import { Context } from "../../../store/context/context";
import { translate } from "../../../store/hooks/useMix";
import { RouteLinks } from "../../../store/hooks/useRouteLinks";
import EntityList from "../../../components/ui/EntityList";

const SliderList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="slider"
            title={translate('allSlider', state.lang.code)}
            createLink={RouteLinks.createSlider}
        />
    );
};

export default SliderList;
