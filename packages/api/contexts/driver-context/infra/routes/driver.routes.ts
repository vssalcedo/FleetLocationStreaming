import { Router, json } from 'express';
import { container } from 'tsyringe';
import { validateBody, validateParams } from '@domusjs/infrastructure';
import { CommandBus, QueryBus } from '@domusjs/core';

import { GetDriverLocationQuery } from '../../application/queries/get-driver-location.query';
import { UpdateDriverLocationCommand } from '../../application/commands/update-driver-location.command';
import { Coordinates } from '../../../../../shared/vo/coordinates.vo';
import { UpdateDriverLocationSchema } from '../schemas/update-driver-location.schema';
import { DriverLocationDto } from '../../application/dtos/driver-location.dto';
import { DriverIdSchema } from '../schemas/driver-id.schema';


export function createDriversRouter(): Router {

    const router = Router();
    router.use(json());


    // Updates the driver's location
    router.post('/:id/location',
        validateBody(UpdateDriverLocationSchema),
        validateParams(DriverIdSchema),
        async (req, res, next) => {

            const commandBus = container.resolve<CommandBus>('CommandBus');

            const coordinates = Coordinates.create({
                latitude: req.body.latitude,
                longitude: req.body.longitude
            });

            await commandBus.dispatch(new UpdateDriverLocationCommand(req.params.id, coordinates));

            res.status(200).send();
        });

        
    // Gets the driver's location
    router.get('/:id/location', validateParams(DriverIdSchema), async (req, res, next) => {
        const queryBus = container.resolve<QueryBus>('QueryBus');

        const location = await queryBus.ask<GetDriverLocationQuery, DriverLocationDto>(
            new GetDriverLocationQuery(req.params.id)
        );

        res.status(200).json(location);
    });

    return router;
}
