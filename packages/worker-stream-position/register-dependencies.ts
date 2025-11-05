import { registerDomusCore, PinoLogger } from '@domusjs/infrastructure';

export async function registerWorkerDependencies() {

    registerDomusCore({
        logger: new PinoLogger()
    });
};
