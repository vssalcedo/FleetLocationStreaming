import { ValueObject, ValidationError } from "@domusjs/core";

interface CoordinatesProps {
    latitude: number;
    longitude: number;
}

export class Coordinates extends ValueObject<CoordinatesProps> {
    constructor(props: CoordinatesProps) {
        super(props);
    }

    static create(props: CoordinatesProps): Coordinates {
        if(typeof props.latitude === 'string') {
            props.latitude = parseFloat(props.latitude);
        }
        if(typeof props.longitude === 'string') {
            props.longitude = parseFloat(props.longitude);
        }
        if(isNaN(props.latitude) || isNaN(props.longitude)) {
            throw new ValidationError('Invalid coordinates');
        }
        return new Coordinates(props);
    }

    latitude(): number {
        return this.props.latitude;
    }

    longitude(): number {
        return this.props.longitude;
    }
}
