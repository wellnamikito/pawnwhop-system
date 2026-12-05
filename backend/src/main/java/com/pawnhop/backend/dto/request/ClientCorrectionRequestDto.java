package com.pawnhop.backend.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** Fields an operational employee may correct in a client card. */
public record ClientCorrectionRequestDto(
        @NotBlank(message = "Введите фамилию клиента.")
        @Size(max = 100, message = "Фамилия не должна превышать 100 символов.")
        String lastName,

        @NotBlank(message = "Введите имя клиента.")
        @Size(max = 100, message = "Имя не должно превышать 100 символов.")
        String firstName,

        @Size(max = 100, message = "Отчество не должно превышать 100 символов.")
        String middleName,

        LocalDate birthDate,

        @Size(max = 100, message = "Адрес не должен превышать 100 символов.")
        String address,

        @Size(max = 100, message = "Телефон не должен превышать 100 символов.")
        String phone
) {
}
