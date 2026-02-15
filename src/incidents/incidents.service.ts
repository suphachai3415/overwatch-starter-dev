import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateIncidentDto } from './dto/create-incident.dto';
import { UpdateIncidentDto } from './dto/update-incident.dto';
import { Incident } from './entities/incident.entity';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class IncidentsService {
    constructor(
        @InjectRepository(Incident)
        private incidentsRepository: Repository<Incident>,
        private eventsGateway: EventsGateway,
    ) { }

    async create(createIncidentDto: CreateIncidentDto) {
        const analysis = this.analyzeThreat(createIncidentDto.text);

        // Priority: Use provided coordinates, else generate random ones around Bangkok
        const latitude = createIncidentDto.latitude ?? (13.7563 + (Math.random() - 0.5) * 0.1);
        const longitude = createIncidentDto.longitude ?? (100.5018 + (Math.random() - 0.5) * 0.1);

        const incident = this.incidentsRepository.create({
            text: createIncidentDto.text,
            type: analysis.type,
            priority: analysis.priority,
            latitude,
            longitude,
        });
        const saved = await this.incidentsRepository.save(incident);
        this.eventsGateway.emitNewIncident(saved);

        // Logic สำหรับการ Dispatch ไปยัง Agent Hub / Dispatch Server
        if (saved.priority === 'HIGH') {
            this.dispatchHighPriorityIncident(saved);
        }

        return saved;
    }

    private dispatchHighPriorityIncident(incident: Incident): void {
        const axios = require('axios');
        const dispatchUrl = 'http://localhost:4000/dispatch';
        const payload = {
            ...incident,
            timestamp: new Date()
        };

        console.log(`[Overwatch Core] HIGH Priority detected. Dispatching to ${dispatchUrl}...`);

        // Fire and Forget
        axios.post(dispatchUrl, payload)
            .then((response: any) => {
                console.log(`[Overwatch Core] Dispatch successful:`, response.data);
            })
            .catch((error: any) => {
                console.error(`[Overwatch Core] Dispatch failed:`, error.message);
            });
    }

    analyzeThreat(text: string): { type: string; priority: string } {
        if (!text) {
            return { type: 'UNCLEAR', priority: 'LOW' };
        }
        const highRisk = ['ไฟ', 'ระเบิด', 'ชน', 'ตาย', 'fire', 'bomb', 'crash', 'dead', 'emergency'];
        const lowRisk = ['รถติด', 'น้ำท่วม', 'traffic', 'flood'];

        if (highRisk.some((word) => text.toLowerCase().includes(word))) {
            return { type: 'ACCIDENT', priority: 'HIGH' };
        }

        if (lowRisk.some((word) => text.includes(word))) {
            return { type: 'GENERAL', priority: 'LOW' };
        }

        return { type: 'UNCLEAR', priority: 'LOW' };
    }

    findAll() {
        return this.incidentsRepository.find();
    }

    findOne(id: string) {
        return this.incidentsRepository.findOneBy({ id });
    }

    async update(id: string, updateIncidentDto: UpdateIncidentDto) {
        await this.incidentsRepository.update(id, updateIncidentDto);
        return this.findOne(id);
    }

    async remove(id: string) {
        await this.incidentsRepository.delete(id);
        return { deleted: true };
    }
}
