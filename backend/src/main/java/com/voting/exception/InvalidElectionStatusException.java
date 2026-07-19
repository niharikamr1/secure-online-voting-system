package com.voting.exception;

public class InvalidElectionStatusException extends RuntimeException {

    public InvalidElectionStatusException(String message) {
        super(message);
    }
}
